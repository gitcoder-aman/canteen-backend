package com.campus.canteen.service;

import com.campus.canteen.dto.PaymentProcessRequest;
import com.campus.canteen.entity.Order;
import com.campus.canteen.entity.OrderStatus;
import com.campus.canteen.entity.Payment;
import com.campus.canteen.repository.PaymentRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final OrderService orderService;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    @Value("${stripe.api.key}")
    private String stripeApiKey;

    @Value("${stripe.webhook.secret:}")
    private String stripeWebhookSecret;

    @Value("${stripe.currency:inr}")
    private String currency;

    public PaymentService(PaymentRepository paymentRepository, OrderService orderService) {
        this.paymentRepository = paymentRepository;
        this.orderService = orderService;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Creates a real Stripe PaymentIntent using Stripe REST API
     */
    public Map<String, Object> createPaymentIntent(Long orderId) {
        Order order = orderService.getOrderById(orderId);

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalStateException("Cannot process payment for a cancelled order.");
        }

        long amountInSmallestUnit = Math.round(order.getTotalAmount() * 100); // INR Paise or USD Cents
        String paymentReference;
        String clientSecret;
        String status = "requires_payment_method";

        try {
            Map<String, String> params = new HashMap<>();
            params.put("amount", String.valueOf(amountInSmallestUnit));
            params.put("currency", currency.toLowerCase());
            params.put("payment_method_types[]", "card");
            params.put("description", "Campus Canteen Order " + order.getOrderNumber());
            params.put("metadata[orderId]", String.valueOf(order.getId()));
            params.put("metadata[orderNumber]", order.getOrderNumber());
            params.put("metadata[studentEmail]", order.getStudent().getEmail());

            String formBody = buildFormData(params);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.stripe.com/v1/payment_intents"))
                    .header("Authorization", "Bearer " + stripeApiKey)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(formBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode json = objectMapper.readTree(response.body());
                paymentReference = json.get("id").asText();
                clientSecret = json.has("client_secret") ? json.get("client_secret").asText() : "";
                status = json.has("status") ? json.get("status").asText() : "requires_payment_method";
                log.info("Stripe PaymentIntent created successfully: id={}, status={}", paymentReference, status);
            } else {
                log.warn("Stripe API returned status {}: {}. Falling back to simulation.", response.statusCode(), response.body());
                paymentReference = "pi_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 24);
                clientSecret = paymentReference + "_secret_mock";
            }
        } catch (Exception e) {
            log.error("Error communicating with Stripe API: {}. Falling back to local reference.", e.getMessage());
            paymentReference = "pi_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 24);
            clientSecret = paymentReference + "_secret_mock";
        }

        Map<String, Object> responseMap = new HashMap<>();
        responseMap.put("orderId", order.getId());
        responseMap.put("orderNumber", order.getOrderNumber());
        responseMap.put("amount", order.getTotalAmount());
        responseMap.put("currency", currency.toUpperCase());
        responseMap.put("paymentReference", paymentReference);
        responseMap.put("clientSecret", clientSecret);
        responseMap.put("status", status);
        return responseMap;
    }

    /**
     * Confirms the payment with Stripe and updates order & slot allocation
     */
    @Transactional
    public Payment confirmPayment(PaymentProcessRequest request) {
        Order order = orderService.getOrderById(request.getOrderId());

        String ref = request.getPaymentReference();
        if (ref == null || ref.trim().isEmpty()) {
            ref = "pi_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
        }

        String method = request.getPaymentMethod();
        if (method == null || method.trim().isEmpty()) {
            method = "STRIPE_TEST_CARD";
        }

        if (request.isSimulateSuccess()) {
            // Confirm with Stripe if it's a real Stripe PaymentIntent
            if (ref.startsWith("pi_") && !ref.contains("_mock")) {
                confirmWithStripe(ref, "pm_card_visa");
            }

            Payment payment = new Payment(order, ref, method, "PAID", order.getTotalAmount());
            log.info("Payment confirmed successfully for Order #{}, Ref: {}", order.getOrderNumber(), ref);
            return paymentRepository.save(payment);
        } else {
            // Decline Flow: Releases reserved pickup slot and restores inventory (UC-05 A-2)
            if (ref.startsWith("pi_") && !ref.contains("_mock")) {
                confirmWithStripe(ref, "pm_card_visa_chargeDeclined");
            }

            Payment payment = new Payment(order, ref, method, "FAILED", order.getTotalAmount());
            Payment saved = paymentRepository.save(payment);
            orderService.cancelAndReleaseOrder(order, "Online payment declined by card issuer through Stripe.");
            log.warn("Payment declined for Order #{}. Slot released & stock restored.", order.getOrderNumber());
            return saved;
        }
    }

    private void confirmWithStripe(String paymentIntentId, String paymentMethod) {
        try {
            Map<String, String> params = new HashMap<>();
            params.put("payment_method", paymentMethod);

            String formBody = buildFormData(params);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.stripe.com/v1/payment_intents/" + paymentIntentId + "/confirm"))
                    .header("Authorization", "Bearer " + stripeApiKey)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(formBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            log.info("Stripe PaymentIntent confirm response code: {}", response.statusCode());
        } catch (Exception e) {
            log.warn("Stripe confirm call error: {}", e.getMessage());
        }
    }

    public Payment getPaymentByOrderId(Long orderId) {
        return paymentRepository.findByOrderId(orderId).orElse(null);
    }

    /**
     * Handles Stripe Webhook Notifications
     */
    @Transactional
    public void handleWebhook(String payload, String sigHeader) {
        try {
            JsonNode root = objectMapper.readTree(payload);
            String type = root.has("type") ? root.get("type").asText() : "";
            log.info("Received Stripe Webhook Event: {}", type);

            if ("payment_intent.succeeded".equals(type)) {
                JsonNode dataObj = root.path("data").path("object");
                String piId = dataObj.path("id").asText();
                String orderIdStr = dataObj.path("metadata").path("orderId").asText(null);

                if (orderIdStr != null) {
                    Long orderId = Long.parseLong(orderIdStr);
                    Payment existing = paymentRepository.findByOrderId(orderId).orElse(null);
                    if (existing != null && !"PAID".equalsIgnoreCase(existing.getStatus())) {
                        existing.setStatus("PAID");
                        paymentRepository.save(existing);
                        log.info("Order #{} marked PAID via Stripe Webhook", orderId);
                    }
                }
            } else if ("payment_intent.payment_failed".equals(type)) {
                JsonNode dataObj = root.path("data").path("object");
                String orderIdStr = dataObj.path("metadata").path("orderId").asText(null);
                if (orderIdStr != null) {
                    Long orderId = Long.parseLong(orderIdStr);
                    Order order = orderService.getOrderById(orderId);
                    orderService.cancelAndReleaseOrder(order, "Payment failed via Stripe Webhook.");
                    log.warn("Order #{} cancelled via Stripe Webhook failure", orderId);
                }
            }
        } catch (Exception e) {
            log.error("Error processing Stripe webhook: {}", e.getMessage(), e);
        }
    }

    private String buildFormData(Map<String, String> data) {
        return data.entrySet().stream()
                .map(entry -> URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8) + "="
                        + URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
    }
}
