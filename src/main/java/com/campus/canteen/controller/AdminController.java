package com.campus.canteen.controller;

import com.campus.canteen.dto.ApiResponse;
import com.campus.canteen.dto.CategoryRequest;
import com.campus.canteen.dto.CounterRequest;
import com.campus.canteen.dto.MenuItemRequest;
import com.campus.canteen.entity.Category;
import com.campus.canteen.entity.Counter;
import com.campus.canteen.entity.MenuItem;
import com.campus.canteen.service.AdminService;
import com.campus.canteen.service.MenuService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final MenuService menuService;

    public AdminController(AdminService adminService, MenuService menuService) {
        this.adminService = adminService;
        this.menuService = menuService;
    }

    // Categories
    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<Category>>> getCategories() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getAllCategories()));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<Category>> createCategory(@RequestBody CategoryRequest request) {
        try {
            Category category = adminService.createCategory(request);
            return ResponseEntity.ok(ApiResponse.ok("Category created successfully", category));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/categories/{id}")
    public ResponseEntity<ApiResponse<Category>> updateCategory(
            @PathVariable Long id,
            @RequestBody CategoryRequest request) {
        try {
            Category category = adminService.updateCategory(id, request);
            return ResponseEntity.ok(ApiResponse.ok("Category updated successfully", category));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PatchMapping("/categories/{id}/toggle")
    public ResponseEntity<ApiResponse<String>> toggleCategory(@PathVariable Long id) {
        try {
            adminService.toggleCategoryActive(id);
            return ResponseEntity.ok(ApiResponse.ok("Category status toggled successfully", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    // Counters
    @GetMapping("/counters")
    public ResponseEntity<ApiResponse<List<Counter>>> getCounters() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getAllCounters()));
    }

    @PostMapping("/counters")
    public ResponseEntity<ApiResponse<Counter>> createCounter(@RequestBody CounterRequest request) {
        try {
            Counter counter = adminService.createCounter(request);
            return ResponseEntity.ok(ApiResponse.ok("Counter created successfully", counter));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/counters/{id}")
    public ResponseEntity<ApiResponse<Counter>> updateCounter(
            @PathVariable Long id,
            @RequestBody CounterRequest request) {
        try {
            Counter counter = adminService.updateCounter(id, request);
            return ResponseEntity.ok(ApiResponse.ok("Counter updated successfully", counter));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PatchMapping("/counters/{id}/toggle")
    public ResponseEntity<ApiResponse<String>> toggleCounter(@PathVariable Long id) {
        try {
            adminService.toggleCounterActive(id);
            return ResponseEntity.ok(ApiResponse.ok("Counter status toggled successfully", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    // Menu Items
    @GetMapping("/menu")
    public ResponseEntity<ApiResponse<List<MenuItem>>> getMenuItems() {
        return ResponseEntity.ok(ApiResponse.ok(menuService.getAllMenuItems()));
    }

    @PostMapping("/menu")
    public ResponseEntity<ApiResponse<MenuItem>> createMenuItem(@RequestBody MenuItemRequest request) {
        try {
            MenuItem item = menuService.createMenuItem(request);
            return ResponseEntity.ok(ApiResponse.ok("Menu item created successfully", item));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/menu/{id}")
    public ResponseEntity<ApiResponse<MenuItem>> updateMenuItem(
            @PathVariable Long id,
            @RequestBody MenuItemRequest request) {
        try {
            MenuItem item = menuService.updateMenuItem(id, request);
            return ResponseEntity.ok(ApiResponse.ok("Menu item updated successfully", item));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @DeleteMapping("/menu/{id}")
    public ResponseEntity<ApiResponse<String>> deleteMenuItem(@PathVariable Long id) {
        try {
            String msg = menuService.deleteOrDeactivateMenuItem(id);
            return ResponseEntity.ok(ApiResponse.ok(msg, null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PatchMapping("/menu/{id}/toggle")
    public ResponseEntity<ApiResponse<MenuItem>> toggleMenuItem(@PathVariable Long id) {
        try {
            MenuItem item = menuService.toggleMenuItemActive(id);
            String status = item.isActive() ? "activated" : "deactivated";
            return ResponseEntity.ok(ApiResponse.ok("Menu item " + status + " successfully", item));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    // Reports & Statistics
    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getReports(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) Long counterId,
            @RequestParam(required = false) Long categoryId) {
        try {
            Map<String, Object> reports = adminService.getReportsAndStatistics(startDate, endDate, counterId, categoryId);
            return ResponseEntity.ok(ApiResponse.ok(reports));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
