package com.campus.canteen.controller;

import com.campus.canteen.dto.ApiResponse;
import com.campus.canteen.entity.Category;
import com.campus.canteen.entity.Counter;
import com.campus.canteen.entity.MenuItem;
import com.campus.canteen.repository.CategoryRepository;
import com.campus.canteen.repository.CounterRepository;
import com.campus.canteen.service.MenuService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/menu")
public class MenuController {

    private final MenuService menuService;
    private final CategoryRepository categoryRepository;
    private final CounterRepository counterRepository;

    public MenuController(MenuService menuService,
                          CategoryRepository categoryRepository,
                          CounterRepository counterRepository) {
        this.menuService = menuService;
        this.categoryRepository = categoryRepository;
        this.counterRepository = counterRepository;
    }

    @GetMapping("/public")
    public ResponseEntity<ApiResponse<List<MenuItem>>> getPublicMenu(
            @RequestParam(required = false) Long counterId,
            @RequestParam(required = false) Long categoryId) {
        List<MenuItem> items = menuService.getPublicMenu(counterId, categoryId);
        return ResponseEntity.ok(ApiResponse.ok(items));
    }

    @GetMapping("/public/{id}")
    public ResponseEntity<ApiResponse<MenuItem>> getMenuItemById(@PathVariable Long id) {
        try {
            MenuItem item = menuService.getMenuItemById(id);
            if (!item.isActive() ||
                (item.getCounter() != null && !item.getCounter().isActive()) ||
                (item.getCategory() != null && !item.getCategory().isActive())) {
                return ResponseEntity.badRequest().body(ApiResponse.error("This menu item is currently unavailable because its counter or category is inactive."));
            }
            return ResponseEntity.ok(ApiResponse.ok(item));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/public/categories")
    public ResponseEntity<ApiResponse<List<Category>>> getPublicCategories() {
        return ResponseEntity.ok(ApiResponse.ok(categoryRepository.findAllByActiveTrue()));
    }

    @GetMapping("/public/counters")
    public ResponseEntity<ApiResponse<List<Counter>>> getPublicCounters() {
        return ResponseEntity.ok(ApiResponse.ok(counterRepository.findAllByActiveTrue()));
    }
}
