package com.campus.canteen.service;

import com.campus.canteen.dto.OrderItemRequest;
import com.campus.canteen.dto.OrderRequest;
import com.campus.canteen.entity.*;
import com.campus.canteen.repository.MenuItemRepository;
import com.campus.canteen.repository.OrderRepository;
import com.campus.canteen.repository.PickupSlotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final MenuItemRepository menuItemRepository;
    private final PickupSlotRepository pickupSlotRepository;

    public OrderService(OrderRepository orderRepository,
                        MenuItemRepository menuItemRepository,
                        PickupSlotRepository pickupSlotRepository) {
        this.orderRepository = orderRepository;
        this.menuItemRepository = menuItemRepository;
        this.pickupSlotRepository = pickupSlotRepository;
    }

    @Transactional
    public Order placePreOrder(User student, OrderRequest request) {
        if (request.getPickupSlotId() == null) {
            throw new IllegalArgumentException("Please select a pickup time slot");
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Cart cannot be empty. Please select food items.");
        }

        // 1. Validate Pickup Slot & Check Capacity Concurrency
        PickupSlot slot = pickupSlotRepository.findById(request.getPickupSlotId())
                .orElseThrow(() -> new IllegalArgumentException("Selected pickup slot does not exist"));

        if (!slot.isActive()) {
            throw new IllegalStateException("Selected pickup slot is no longer active. Please choose another slot.");
        }

        int activeBookings = orderRepository.countActiveOrdersForSlot(slot.getId());
        if (activeBookings >= slot.getMaxCapacity()) {
            // SRS 3.4.4: If the selected slot becomes full while checking out, ask student to choose another slot.
            throw new IllegalStateException("Selected pickup slot is currently full. Please choose another pickup slot.");
        }

        // 2. Validate Items & Concurrency Stock Check
        Order order = new Order();
        order.setStudent(student);
        order.setPickupSlot(slot);
        order.setStatus(OrderStatus.PLACED);
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());

        // Generate Human-friendly Order Number e.g. ORD-20261022-4821
        String datePrefix = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String randSuffix = String.format("%04d", new Random().nextInt(10000));
        order.setOrderNumber("ORD-" + datePrefix + "-" + randSuffix);

        double total = 0.0;
        List<OrderItem> orderItems = new ArrayList<>();

        for (OrderItemRequest itemReq : request.getItems()) {
            if (itemReq.getQuantity() <= 0) {
                continue;
            }

            MenuItem menuItem = menuItemRepository.findById(itemReq.getMenuItemId())
                    .orElseThrow(() -> new IllegalArgumentException("Item not found: " + itemReq.getMenuItemId()));

            if (!menuItem.isActive() || !menuItem.isAvailable() ||
                (menuItem.getCounter() != null && !menuItem.getCounter().isActive()) ||
                (menuItem.getCategory() != null && !menuItem.getCategory().isActive())) {
                throw new IllegalStateException("Item '" + menuItem.getName() + "' is currently unavailable because its counter or category is inactive.");
            }

            if (menuItem.getStockQuantity() < itemReq.getQuantity()) {
                throw new IllegalStateException("Only " + menuItem.getStockQuantity() + " units available for '" +
                        menuItem.getName() + "'. Please adjust quantity.");
            }

            // Reserve Stock
            menuItem.setStockQuantity(menuItem.getStockQuantity() - itemReq.getQuantity());
            menuItemRepository.save(menuItem);

            OrderItem orderItem = new OrderItem(order, menuItem, itemReq.getQuantity(), menuItem.getPrice());
            total += orderItem.getItemTotal();
            orderItems.add(orderItem);
        }

        if (orderItems.isEmpty()) {
            throw new IllegalArgumentException("No valid items in the order");
        }

        order.setTotalAmount(Math.round(total * 100.0) / 100.0);
        order.setItems(orderItems);

        return orderRepository.save(order);
    }

    public List<Order> getStudentOrders(Long studentId) {
        return orderRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
    }

    public Order getOrderById(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found with ID: " + orderId));
    }

    public List<Order> getStaffQueue(Long counterId) {
        List<Order> queue;
        if (counterId != null) {
            queue = new ArrayList<>(orderRepository.findOrdersByCounterId(counterId));
        } else {
            queue = new ArrayList<>(orderRepository.findAllByOrderByCreatedAtDesc());
        }
        // Sort so the latest / newest incoming order appears at the top of the queue
        queue.sort(Comparator.comparing(Order::getCreatedAt).reversed());
        return queue;
    }

    @Transactional
    public Order updateOrderStatus(Long orderId, OrderStatus newStatus, String cancelReason) {
        Order order = getOrderById(orderId);

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalStateException("Order is already cancelled and cannot be changed.");
        }
        if (order.getStatus() == OrderStatus.COLLECTED) {
            throw new IllegalStateException("Order has already been collected and is completed.");
        }

        // If cancelling, restore stock quantities
        if (newStatus == OrderStatus.CANCELLED) {
            restoreStockForOrder(order);
            order.setCancelReason(cancelReason != null ? cancelReason : "Cancelled by canteen staff");
        }

        order.setStatus(newStatus);
        order.setUpdatedAt(LocalDateTime.now());
        return orderRepository.save(order);
    }

    @Transactional
    public void cancelAndReleaseOrder(Order order, String reason) {
        if (order.getStatus() != OrderStatus.CANCELLED) {
            restoreStockForOrder(order);
            order.setStatus(OrderStatus.CANCELLED);
            order.setCancelReason(reason);
            order.setUpdatedAt(LocalDateTime.now());
            orderRepository.save(order);
        }
    }

    private void restoreStockForOrder(Order order) {
        for (OrderItem item : order.getItems()) {
            MenuItem mi = item.getMenuItem();
            mi.setStockQuantity(mi.getStockQuantity() + item.getQuantity());
            if (mi.getStockQuantity() > 0) {
                mi.setAvailable(true);
            }
            menuItemRepository.save(mi);
        }
    }
}
