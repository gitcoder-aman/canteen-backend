package com.campus.canteen.service;

import com.campus.canteen.entity.MenuItem;
import com.campus.canteen.entity.Order;
import com.campus.canteen.entity.OrderItem;
import com.campus.canteen.entity.OrderStatus;
import com.campus.canteen.entity.User;
import com.campus.canteen.repository.MenuItemRepository;
import com.campus.canteen.repository.OrderRepository;
import com.campus.canteen.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class StaffService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final MenuItemRepository menuItemRepository;

    public StaffService(OrderRepository orderRepository,
                        UserRepository userRepository,
                        MenuItemRepository menuItemRepository) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.menuItemRepository = menuItemRepository;
    }

    public Map<String, Object> getCounterStatistics(User staffPrincipal) {
        User staff = userRepository.findById(staffPrincipal.getId())
                .orElse(staffPrincipal);

        Long counterId = staff.getCounter() != null ? staff.getCounter().getId() : null;
        if (counterId == null) {
            throw new IllegalStateException("Staff user is not assigned to any counter");
        }

        List<Order> counterOrders = orderRepository.findOrdersByCounterId(counterId);

        int totalOrders = counterOrders.size();
        long completedOrders = counterOrders.stream().filter(o -> o.getStatus() == OrderStatus.COLLECTED).count();
        long activeOrders = counterOrders.stream().filter(o ->
                o.getStatus() == OrderStatus.PLACED ||
                o.getStatus() == OrderStatus.ACCEPTED ||
                o.getStatus() == OrderStatus.PREPARING ||
                o.getStatus() == OrderStatus.READY).count();
        long cancelledOrders = counterOrders.stream().filter(o -> o.getStatus() == OrderStatus.CANCELLED).count();

        double totalRevenue = 0.0;
        double todayRevenue = 0.0;
        int totalUnitsSold = 0;
        int todayUnitsSold = 0;
        LocalDate today = LocalDate.now();

        // 1. Initialize stats map for all active counter menu items so full catalog is available
        Map<Long, Map<String, Object>> itemStatsMap = new LinkedHashMap<>();
        List<MenuItem> counterMenuItems = menuItemRepository.findByCounterId(counterId);
        for (MenuItem mi : counterMenuItems) {
            Map<String, Object> stat = new LinkedHashMap<>();
            stat.put("itemId", mi.getId());
            stat.put("name", mi.getName());
            stat.put("description", mi.getDescription() != null ? mi.getDescription() : "");
            stat.put("imageUrl", mi.getImageUrl());
            stat.put("categoryName", mi.getCategory() != null ? mi.getCategory().getName() : "General");
            stat.put("price", mi.getPrice());
            stat.put("stockQuantity", mi.getStockQuantity());
            stat.put("available", mi.isAvailable());
            stat.put("totalSold", 0);
            stat.put("totalRevenue", 0.0);
            stat.put("todaySold", 0);
            stat.put("todayRevenue", 0.0);
            stat.put("activeOrdersCount", 0);
            stat.put("completedOrdersCount", 0);
            stat.put("cancelledOrdersCount", 0);
            itemStatsMap.put(mi.getId(), stat);
        }

        // 2. Aggregate actual sales from all orders belonging to this counter
        for (Order o : counterOrders) {
            boolean isCancelled = (o.getStatus() == OrderStatus.CANCELLED);
            boolean isCompleted = (o.getStatus() == OrderStatus.COLLECTED);
            boolean isActive = (o.getStatus() == OrderStatus.PLACED ||
                                o.getStatus() == OrderStatus.ACCEPTED ||
                                o.getStatus() == OrderStatus.PREPARING ||
                                o.getStatus() == OrderStatus.READY);
            boolean isToday = o.getCreatedAt().toLocalDate().isEqual(today);

            for (OrderItem item : o.getItems()) {
                if (item.getMenuItem() != null && item.getMenuItem().getCounter() != null &&
                    item.getMenuItem().getCounter().getId().equals(counterId)) {

                    Long mId = item.getMenuItem().getId();
                    Map<String, Object> stat = itemStatsMap.computeIfAbsent(mId, k -> {
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("itemId", mId);
                        m.put("name", item.getMenuItem().getName());
                        m.put("description", item.getMenuItem().getDescription() != null ? item.getMenuItem().getDescription() : "");
                        m.put("imageUrl", item.getMenuItem().getImageUrl());
                        m.put("categoryName", item.getMenuItem().getCategory() != null ? item.getMenuItem().getCategory().getName() : "General");
                        m.put("price", item.getPrice());
                        m.put("stockQuantity", item.getMenuItem().getStockQuantity());
                        m.put("available", item.getMenuItem().isAvailable());
                        m.put("totalSold", 0);
                        m.put("totalRevenue", 0.0);
                        m.put("todaySold", 0);
                        m.put("todayRevenue", 0.0);
                        m.put("activeOrdersCount", 0);
                        m.put("completedOrdersCount", 0);
                        m.put("cancelledOrdersCount", 0);
                        return m;
                    });

                    int qty = item.getQuantity();
                    double lineTotal = item.getItemTotal();

                    if (!isCancelled) {
                        totalRevenue += lineTotal;
                        totalUnitsSold += qty;

                        int currentTotalSold = (int) stat.get("totalSold") + qty;
                        double currentTotalRev = (double) stat.get("totalRevenue") + lineTotal;
                        stat.put("totalSold", currentTotalSold);
                        stat.put("totalRevenue", Math.round(currentTotalRev * 100.0) / 100.0);

                        if (isToday) {
                            todayRevenue += lineTotal;
                            todayUnitsSold += qty;
                            int currentTodaySold = (int) stat.get("todaySold") + qty;
                            double currentTodayRev = (double) stat.get("todayRevenue") + lineTotal;
                            stat.put("todaySold", currentTodaySold);
                            stat.put("todayRevenue", Math.round(currentTodayRev * 100.0) / 100.0);
                        }

                        if (isCompleted) {
                            stat.put("completedOrdersCount", (int) stat.get("completedOrdersCount") + qty);
                        } else if (isActive) {
                            stat.put("activeOrdersCount", (int) stat.get("activeOrdersCount") + qty);
                        }
                    } else {
                        stat.put("cancelledOrdersCount", (int) stat.get("cancelledOrdersCount") + qty);
                    }
                }
            }
        }

        // 3. Build detailed sold menu items list (sorted by totalSold DESC, totalRevenue DESC)
        List<Map<String, Object>> soldMenuItems = new ArrayList<>(itemStatsMap.values());
        soldMenuItems.sort((a, b) -> {
            int cmp = Integer.compare((int) b.get("totalSold"), (int) a.get("totalSold"));
            if (cmp != 0) return cmp;
            return Double.compare((double) b.get("totalRevenue"), (double) a.get("totalRevenue"));
        });

        // 4. Backward-compatible top selling items list
        List<Map<String, Object>> topSelling = soldMenuItems.stream()
                .filter(i -> (int) i.get("totalSold") > 0)
                .limit(5)
                .map(i -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("itemName", i.get("name"));
                    m.put("quantity", i.get("totalSold"));
                    m.put("revenue", i.get("totalRevenue"));
                    return m;
                })
                .collect(Collectors.toList());

        Map<String, Object> stats = new HashMap<>();
        stats.put("counterName", staff.getCounter().getName());
        stats.put("counterId", counterId);
        stats.put("totalOrders", totalOrders);
        stats.put("activeOrders", activeOrders);
        stats.put("completedOrders", completedOrders);
        stats.put("cancelledOrders", cancelledOrders);
        stats.put("totalRevenue", Math.round(totalRevenue * 100.0) / 100.0);
        stats.put("todayRevenue", Math.round(todayRevenue * 100.0) / 100.0);
        stats.put("totalUnitsSold", totalUnitsSold);
        stats.put("todayUnitsSold", todayUnitsSold);
        stats.put("uniqueDishesSold", soldMenuItems.stream().filter(i -> (int) i.get("totalSold") > 0).count());
        stats.put("topSellingItems", topSelling);
        stats.put("soldMenuItems", soldMenuItems);

        return stats;
    }
}
