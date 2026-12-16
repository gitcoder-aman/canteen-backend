package com.campus.canteen.repository;

import com.campus.canteen.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<Order> findAllByOrderByCreatedAtDesc();
    Optional<Order> findByOrderNumber(String orderNumber);

    // Concurrency / Capacity check: count active orders for a slot
    @Query("SELECT COUNT(o) FROM Order o WHERE o.pickupSlot.id = :slotId AND o.status != 'CANCELLED'")
    int countActiveOrdersForSlot(@Param("slotId") Long slotId);

    // Orders for staff counter: find all orders that contain items belonging to a counter
    @Query("SELECT DISTINCT o FROM Order o JOIN o.items i WHERE i.menuItem.counter.id = :counterId")
    List<Order> findOrdersByCounterId(@Param("counterId") Long counterId);

    // Filter orders by date range
    @Query("SELECT o FROM Order o WHERE o.createdAt >= :startDate AND o.createdAt <= :endDate ORDER BY o.createdAt DESC")
    List<Order> findOrdersBetweenDates(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
}
