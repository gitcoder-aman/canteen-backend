package com.campus.canteen.service;

import com.campus.canteen.dto.CategoryRequest;
import com.campus.canteen.dto.CounterRequest;
import com.campus.canteen.entity.*;
import com.campus.canteen.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final CounterRepository counterRepository;
    private final CategoryRepository categoryRepository;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;

    public AdminService(CounterRepository counterRepository,
                        CategoryRepository categoryRepository,
                        OrderRepository orderRepository,
                        PaymentRepository paymentRepository) {
        this.counterRepository = counterRepository;
        this.categoryRepository = categoryRepository;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
    }

    // Counters
    public List<Counter> getAllCounters() {
        return counterRepository.findAll();
    }

    @Transactional
    public Counter createCounter(CounterRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Counter name is required");
        }
        if (counterRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw new IllegalArgumentException("A counter with this name already exists");
        }
        Counter counter = new Counter(request.getName().trim(), request.getDescription());
        return counterRepository.save(counter);
    }

    @Transactional
    public Counter updateCounter(Long id, CounterRequest request) {
        Counter counter = counterRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Counter not found with ID: " + id));
        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            counter.setName(request.getName().trim());
        }
        if (request.getDescription() != null) {
            counter.setDescription(request.getDescription());
        }
        return counterRepository.save(counter);
    }

    @Transactional
    public void toggleCounterActive(Long id) {
        Counter counter = counterRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Counter not found with ID: " + id));
        counter.setActive(!counter.isActive());
        counterRepository.save(counter);
    }

    // Categories
    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    @Transactional
    public Category createCategory(CategoryRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Category name is required");
        }
        if (categoryRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw new IllegalArgumentException("A category with this name already exists");
        }
        Category category = new Category(request.getName().trim(), request.getDescription());
        return categoryRepository.save(category);
    }

    @Transactional
    public Category updateCategory(Long id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with ID: " + id));
        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            category.setName(request.getName().trim());
        }
        if (request.getDescription() != null) {
            category.setDescription(request.getDescription());
        }
        return categoryRepository.save(category);
    }

    @Transactional
    public void toggleCategoryActive(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with ID: " + id));
        category.setActive(!category.isActive());
        categoryRepository.save(category);
    }

    // Reports and Analytics (SRS 3.4.11 / UC-11 / PB-19, PB-20)
    public Map<String, Object> getReportsAndStatistics(String startDateStr, String endDateStr, Long counterId, Long categoryId) {
        LocalDateTime start = (startDateStr != null && !startDateStr.isEmpty())
                ? LocalDate.parse(startDateStr).atStartOfDay()
                : LocalDate.now().minusDays(30).atStartOfDay();

        LocalDateTime end = (endDateStr != null && !endDateStr.isEmpty())
                ? LocalDate.parse(endDateStr).atTime(LocalTime.MAX)
                : LocalDate.now().atTime(LocalTime.MAX);

        List<Order> orders = orderRepository.findOrdersBetweenDates(start, end);

        // Filter by counter if requested
        if (counterId != null) {
            orders = orders.stream()
                    .filter(o -> o.getItems().stream().anyMatch(i -> i.getMenuItem().getCounter().getId().equals(counterId)))
                    .collect(Collectors.toList());
        }

        // Filter by category if requested
        if (categoryId != null) {
            orders = orders.stream()
                    .filter(o -> o.getItems().stream().anyMatch(i -> i.getMenuItem().getCategory().getId().equals(categoryId)))
                    .collect(Collectors.toList());
        }

        int totalOrders = orders.size();
        long completedOrders = orders.stream().filter(o -> o.getStatus() == OrderStatus.COLLECTED).count();
        long cancelledOrders = orders.stream().filter(o -> o.getStatus() == OrderStatus.CANCELLED).count();
        long activeOrders = totalOrders - completedOrders - cancelledOrders;

        double totalRevenue = orders.stream()
                .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                .mapToDouble(Order::getTotalAmount)
                .sum();
        totalRevenue = Math.round(totalRevenue * 100.0) / 100.0;

        long nonCancelledOrders = totalOrders - cancelledOrders;
        double averageOrderValue = (nonCancelledOrders > 0) ? (totalRevenue / nonCancelledOrders) : 0.0;
        averageOrderValue = Math.round(averageOrderValue * 100.0) / 100.0;

        // Sales by counter
        Map<String, Double> counterRevenue = new HashMap<>();
        Map<String, Integer> counterOrderCounts = new HashMap<>();
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.CANCELLED) continue;
            for (OrderItem item : o.getItems()) {
                String cName = item.getMenuItem().getCounter().getName();
                counterRevenue.put(cName, Math.round((counterRevenue.getOrDefault(cName, 0.0) + item.getItemTotal()) * 100.0) / 100.0);
                counterOrderCounts.put(cName, counterOrderCounts.getOrDefault(cName, 0) + 1);
            }
        }

        // Sales by category
        Map<String, Double> categoryRevenue = new HashMap<>();
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.CANCELLED) continue;
            for (OrderItem item : o.getItems()) {
                String catName = item.getMenuItem().getCategory().getName();
                categoryRevenue.put(catName, Math.round((categoryRevenue.getOrDefault(catName, 0.0) + item.getItemTotal()) * 100.0) / 100.0);
            }
        }

        // Top Selling Items
        Map<String, Integer> itemQuantities = new HashMap<>();
        Map<String, Double> itemRevenues = new HashMap<>();
        Map<String, String> itemCounters = new HashMap<>();
        for (Order o : orders) {
            if (o.getStatus() == OrderStatus.CANCELLED) continue;
            for (OrderItem item : o.getItems()) {
                String itemName = item.getMenuItem().getName();
                itemQuantities.put(itemName, itemQuantities.getOrDefault(itemName, 0) + item.getQuantity());
                itemRevenues.put(itemName, Math.round((itemRevenues.getOrDefault(itemName, 0.0) + item.getItemTotal()) * 100.0) / 100.0);
                if (item.getMenuItem().getCounter() != null) {
                    itemCounters.put(itemName, item.getMenuItem().getCounter().getName());
                }
            }
        }

        List<Map<String, Object>> topItems = itemQuantities.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(5)
                .map(e -> {
                    Map<String, Object> m = new HashMap<>();
                    String itemName = e.getKey();
                    int qty = e.getValue();
                    double rev = itemRevenues.getOrDefault(itemName, 0.0);
                    String counterName = itemCounters.getOrDefault(itemName, "");
                    m.put("itemName", itemName);
                    m.put("counterName", counterName);
                    m.put("quantity", qty);
                    m.put("quantitySold", qty);
                    m.put("revenue", rev);
                    return m;
                })
                .collect(Collectors.toList());

        // Detailed order transaction records with student, pickup slot & payment status
        List<Map<String, Object>> orderList = orders.stream().map(o -> {
            Map<String, Object> om = new HashMap<>();
            om.put("id", o.getId());
            om.put("orderNumber", o.getOrderNumber());
            om.put("studentName", o.getStudent() != null ? o.getStudent().getName() : "Unknown Student");
            om.put("student", o.getStudent());
            om.put("pickupSlotName", o.getPickupSlot() != null ? o.getPickupSlot().getSlotName() : "Standard Pickup");
            om.put("pickupSlot", o.getPickupSlot());
            om.put("status", o.getStatus().name());
            om.put("totalAmount", o.getTotalAmount());
            om.put("cancelReason", o.getCancelReason());
            om.put("createdAt", o.getCreatedAt());
            om.put("updatedAt", o.getUpdatedAt());
            om.put("items", o.getItems());

            String paymentStatus = "PAID";
            if (o.getStatus() == OrderStatus.CANCELLED) {
                paymentStatus = "REFUNDED";
            }
            if (paymentRepository != null) {
                Optional<Payment> p = paymentRepository.findByOrderId(o.getId());
                if (p.isPresent() && p.get().getStatus() != null) {
                    paymentStatus = p.get().getStatus();
                }
            }
            om.put("paymentStatus", paymentStatus);
            return om;
        }).collect(Collectors.toList());

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalOrders", totalOrders);
        stats.put("totalRevenue", totalRevenue);
        stats.put("averageOrderValue", averageOrderValue);
        stats.put("avgOrderValue", averageOrderValue);
        stats.put("completedOrders", completedOrders);
        stats.put("cancelledOrders", cancelledOrders);
        stats.put("activeOrders", activeOrders);
        stats.put("startDate", start.toLocalDate().toString());
        stats.put("endDate", end.toLocalDate().toString());
        stats.put("counterRevenue", counterRevenue);
        stats.put("revenueByCounter", counterRevenue);
        stats.put("categoryRevenue", categoryRevenue);
        stats.put("revenueByCategory", categoryRevenue);
        stats.put("topItems", topItems);
        stats.put("topSellingItems", topItems);
        stats.put("orders", orderList);
        stats.put("hasData", totalOrders > 0);

        return stats;
    }
}
