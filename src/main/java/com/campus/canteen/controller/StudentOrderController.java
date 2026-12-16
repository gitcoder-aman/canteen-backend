package com.campus.canteen.controller;

import com.campus.canteen.dto.ApiResponse;
import com.campus.canteen.dto.OrderRequest;
import com.campus.canteen.entity.Order;
import com.campus.canteen.entity.User;
import com.campus.canteen.service.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student/orders")
@PreAuthorize("hasRole('STUDENT')")
public class StudentOrderController {

    private final OrderService orderService;

    public StudentOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Order>> placeOrder(
            @AuthenticationPrincipal User student,
            @RequestBody OrderRequest request) {
        try {
            Order order = orderService.placePreOrder(student, request);
            return ResponseEntity.ok(ApiResponse.ok("Order placed and pickup slot reserved successfully!", order));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(ApiResponse.error("Failed to place order: " + e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Order>>> getMyOrders(@AuthenticationPrincipal User student) {
        List<Order> orders = orderService.getStudentOrders(student.getId());
        return ResponseEntity.ok(ApiResponse.ok(orders));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Order>> getOrderDetails(
            @AuthenticationPrincipal User student,
            @PathVariable Long id) {
        try {
            Order order = orderService.getOrderById(id);
            if (!order.getStudent().getId().equals(student.getId())) {
                return ResponseEntity.status(403).body(ApiResponse.error("Access denied: Not your order"));
            }
            return ResponseEntity.ok(ApiResponse.ok(order));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
