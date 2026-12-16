package com.campus.canteen.controller;

import com.campus.canteen.dto.ApiResponse;
import com.campus.canteen.dto.PaymentProcessRequest;
import com.campus.canteen.entity.Payment;
import com.campus.canteen.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payment")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create-intent")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createPaymentIntent(@RequestParam Long orderId) {
        try {
            Map<String, Object> intent = paymentService.createPaymentIntent(orderId);
            return ResponseEntity.ok(ApiResponse.ok("Payment intent generated successfully", intent));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PostMapping("/confirm")
    public ResponseEntity<ApiResponse<Payment>> confirmPayment(@RequestBody PaymentProcessRequest request) {
        try {
            Payment payment = paymentService.confirmPayment(request);
            if ("FAILED".equalsIgnoreCase(payment.getStatus())) {
                return ResponseEntity.badRequest().body(
                        new ApiResponse<>(false, "Payment was declined or failed. The reserved pickup slot has been safely released.", payment)
                );
            }
            return ResponseEntity.ok(ApiResponse.ok("Payment confirmed successfully! Order is placed.", payment));
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(ApiResponse.error("Payment error: " + e.getMessage()));
        }
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<Payment>> getPaymentByOrderId(@PathVariable Long orderId) {
        Payment payment = paymentService.getPaymentByOrderId(orderId);
        if (payment == null) {
            return ResponseEntity.badRequest().body(ApiResponse.error("No payment found for this order"));
        }
        return ResponseEntity.ok(ApiResponse.ok(payment));
    }

    @PostMapping("/webhook")
    public ResponseEntity<String> handleStripeWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "Stripe-Signature", required = false) String sigHeader) {
        paymentService.handleWebhook(payload, sigHeader);
        return ResponseEntity.ok("{\"received\":true}");
    }
}
