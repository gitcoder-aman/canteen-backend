package com.campus.canteen.controller;

import com.campus.canteen.dto.ApiResponse;
import com.campus.canteen.dto.StatusUpdateRequest;
import com.campus.canteen.dto.StockUpdateRequest;
import com.campus.canteen.entity.MenuItem;
import com.campus.canteen.entity.Order;
import com.campus.canteen.entity.User;
import com.campus.canteen.repository.UserRepository;
import com.campus.canteen.service.MenuService;
import com.campus.canteen.service.OrderService;
import com.campus.canteen.service.StaffService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/staff")
@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
public class StaffController {

    private final OrderService orderService;
    private final MenuService menuService;
    private final StaffService staffService;
    private final UserRepository userRepository;

    public StaffController(OrderService orderService,
                           MenuService menuService,
                           StaffService staffService,
                           UserRepository userRepository) {
        this.orderService = orderService;
        this.menuService = menuService;
        this.staffService = staffService;
        this.userRepository = userRepository;
    }

    @GetMapping("/queue")
    public ResponseEntity<ApiResponse<List<Order>>> getOrderQueue(@AuthenticationPrincipal User staffPrincipal) {
        User staff = userRepository.findById(staffPrincipal.getId()).orElse(staffPrincipal);
        Long counterId = staff.getCounter() != null ? staff.getCounter().getId() : null;
        List<Order> queue = orderService.getStaffQueue(counterId);
        return ResponseEntity.ok(ApiResponse.ok(queue));
    }

    @PatchMapping("/orders/{id}/status")
    public ResponseEntity<ApiResponse<Order>> updateOrderStatus(
            @PathVariable Long id,
            @RequestBody StatusUpdateRequest request) {
        try {
            Order updated = orderService.updateOrderStatus(id, request.getStatus(), request.getCancelReason());
            return ResponseEntity.ok(ApiResponse.ok("Order status updated to " + request.getStatus(), updated));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/menu")
    public ResponseEntity<ApiResponse<List<MenuItem>>> getCounterMenuItems(@AuthenticationPrincipal User staffPrincipal) {
        User staff = userRepository.findById(staffPrincipal.getId()).orElse(staffPrincipal);
        Long counterId = staff.getCounter() != null ? staff.getCounter().getId() : null;
        if (counterId != null) {
            return ResponseEntity.ok(ApiResponse.ok(menuService.getItemsByCounter(counterId)));
        } else {
            return ResponseEntity.ok(ApiResponse.ok(menuService.getAllMenuItems()));
        }
    }

    @PatchMapping("/menu/{id}/stock")
    public ResponseEntity<ApiResponse<MenuItem>> updateStock(
            @PathVariable Long id,
            @RequestBody StockUpdateRequest request) {
        try {
            MenuItem updated = menuService.updateStockAndAvailability(id, request);
            return ResponseEntity.ok(ApiResponse.ok("Stock and availability updated successfully", updated));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/statistics")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getCounterStatistics(@AuthenticationPrincipal User staffPrincipal) {
        try {
            Map<String, Object> stats = staffService.getCounterStatistics(staffPrincipal);
            return ResponseEntity.ok(ApiResponse.ok(stats));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
