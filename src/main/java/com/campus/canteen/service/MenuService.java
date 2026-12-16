package com.campus.canteen.service;

import com.campus.canteen.dto.MenuItemRequest;
import com.campus.canteen.dto.StockUpdateRequest;
import com.campus.canteen.entity.Category;
import com.campus.canteen.entity.Counter;
import com.campus.canteen.entity.MenuItem;
import com.campus.canteen.repository.CategoryRepository;
import com.campus.canteen.repository.CounterRepository;
import com.campus.canteen.repository.MenuItemRepository;
import com.campus.canteen.repository.OrderItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class MenuService {

    private final MenuItemRepository menuItemRepository;
    private final CategoryRepository categoryRepository;
    private final CounterRepository counterRepository;
    private final OrderItemRepository orderItemRepository;

    public MenuService(MenuItemRepository menuItemRepository,
                       CategoryRepository categoryRepository,
                       CounterRepository counterRepository,
                       OrderItemRepository orderItemRepository) {
        this.menuItemRepository = menuItemRepository;
        this.categoryRepository = categoryRepository;
        this.counterRepository = counterRepository;
        this.orderItemRepository = orderItemRepository;
    }

    public List<MenuItem> getPublicMenu(Long counterId, Long categoryId) {
        if (counterId != null && categoryId != null) {
            return menuItemRepository.findPublicActiveItemsByCounterAndCategory(counterId, categoryId);
        } else if (counterId != null) {
            return menuItemRepository.findPublicActiveItemsByCounter(counterId);
        } else if (categoryId != null) {
            return menuItemRepository.findPublicActiveItemsByCategory(categoryId);
        } else {
            return menuItemRepository.findPublicActiveItems();
        }
    }

    public List<MenuItem> getAllMenuItems() {
        return menuItemRepository.findAll();
    }

    public MenuItem getMenuItemById(Long id) {
        return menuItemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Menu item not found with ID: " + id));
    }

    public List<MenuItem> getItemsByCounter(Long counterId) {
        return menuItemRepository.findByCounterId(counterId);
    }

    @Transactional
    public MenuItem updateStockAndAvailability(Long itemId, StockUpdateRequest request) {
        MenuItem item = getMenuItemById(itemId);

        if (request.getStockQuantity() != null) {
            if (request.getStockQuantity() < 0) {
                throw new IllegalArgumentException("Stock quantity cannot be negative");
            }
            item.setStockQuantity(request.getStockQuantity());
        }

        if (request.getAvailable() != null) {
            item.setAvailable(request.getAvailable());
        }

        return menuItemRepository.save(item);
    }

    @Transactional
    public MenuItem createMenuItem(MenuItemRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Menu item name is required");
        }
        if (request.getPrice() == null || request.getPrice() <= 0) {
            throw new IllegalArgumentException("Price must be greater than zero");
        }
        if (request.getCategoryId() == null) {
            throw new IllegalArgumentException("Category is required");
        }
        if (request.getCounterId() == null) {
            throw new IllegalArgumentException("Counter is required");
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Category not found with ID: " + request.getCategoryId()));

        Counter counter = counterRepository.findById(request.getCounterId())
                .orElseThrow(() -> new IllegalArgumentException("Counter not found with ID: " + request.getCounterId()));

        MenuItem item = new MenuItem();
        item.setName(request.getName().trim());
        item.setDescription(request.getDescription());
        item.setPrice(request.getPrice());
        item.setCategory(category);
        item.setCounter(counter);
        item.setStockQuantity(request.getStockQuantity() != null ? request.getStockQuantity() : 50);
        item.setAvailable(request.getAvailable() != null ? request.getAvailable() : item.getStockQuantity() > 0);
        item.setImageUrl(request.getImageUrl());
        item.setActive(request.getActive() != null ? request.getActive() : true);

        return menuItemRepository.save(item);
    }

    @Transactional
    public MenuItem updateMenuItem(Long id, MenuItemRequest request) {
        MenuItem item = getMenuItemById(id);

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            item.setName(request.getName().trim());
        }
        if (request.getDescription() != null) {
            item.setDescription(request.getDescription());
        }
        if (request.getPrice() != null && request.getPrice() > 0) {
            item.setPrice(request.getPrice());
        }
        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new IllegalArgumentException("Category not found: " + request.getCategoryId()));
            item.setCategory(category);
        }
        if (request.getCounterId() != null) {
            Counter counter = counterRepository.findById(request.getCounterId())
                    .orElseThrow(() -> new IllegalArgumentException("Counter not found: " + request.getCounterId()));
            item.setCounter(counter);
        }
        if (request.getStockQuantity() != null) {
            item.setStockQuantity(request.getStockQuantity());
        }
        if (request.getAvailable() != null) {
            item.setAvailable(request.getAvailable());
        }
        if (request.getActive() != null) {
            item.setActive(request.getActive());
            if (!request.getActive()) {
                item.setAvailable(false);
            }
        }
        if (request.getImageUrl() != null) {
            item.setImageUrl(request.getImageUrl());
        }

        return menuItemRepository.save(item);
    }

    @Transactional
    public MenuItem toggleMenuItemActive(Long id) {
        MenuItem item = getMenuItemById(id);
        boolean newStatus = !item.isActive();
        item.setActive(newStatus);
        if (!newStatus) {
            item.setAvailable(false);
        } else {
            item.setAvailable(item.getStockQuantity() > 0);
        }
        return menuItemRepository.save(item);
    }

    @Transactional
    public String deleteOrDeactivateMenuItem(Long id) {
        MenuItem item = getMenuItemById(id);

        // SRS 3.4.10: If a menu item has already been used in an order,
        // it should be deactivated instead of permanently deleted.
        boolean hasOrders = orderItemRepository.existsByMenuItemId(id);
        if (hasOrders) {
            item.setActive(false);
            item.setAvailable(false);
            menuItemRepository.save(item);
            return "Menu item is linked to past orders, so it was safely deactivated instead of deleted.";
        } else {
            menuItemRepository.delete(item);
            return "Menu item permanently deleted successfully.";
        }
    }
}
