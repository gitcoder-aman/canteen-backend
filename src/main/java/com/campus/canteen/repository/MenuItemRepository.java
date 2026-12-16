package com.campus.canteen.repository;

import com.campus.canteen.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    List<MenuItem> findByActiveTrue();
    List<MenuItem> findByCounterIdAndActiveTrue(Long counterId);
    List<MenuItem> findByCategoryIdAndActiveTrue(Long categoryId);
    List<MenuItem> findByCounterIdAndCategoryIdAndActiveTrue(Long counterId, Long categoryId);
    List<MenuItem> findByCounterId(Long counterId);

    // Public / Student menu queries: MUST verify item.active = true AND counter.active = true AND category.active = true
    @Query("SELECT m FROM MenuItem m WHERE m.active = true AND m.counter.active = true AND m.category.active = true")
    List<MenuItem> findPublicActiveItems();

    @Query("SELECT m FROM MenuItem m WHERE m.counter.id = :counterId AND m.active = true AND m.counter.active = true AND m.category.active = true")
    List<MenuItem> findPublicActiveItemsByCounter(@Param("counterId") Long counterId);

    @Query("SELECT m FROM MenuItem m WHERE m.category.id = :categoryId AND m.active = true AND m.counter.active = true AND m.category.active = true")
    List<MenuItem> findPublicActiveItemsByCategory(@Param("categoryId") Long categoryId);

    @Query("SELECT m FROM MenuItem m WHERE m.counter.id = :counterId AND m.category.id = :categoryId AND m.active = true AND m.counter.active = true AND m.category.active = true")
    List<MenuItem> findPublicActiveItemsByCounterAndCategory(@Param("counterId") Long counterId, @Param("categoryId") Long categoryId);
}
