package com.campus.canteen.repository;

import com.campus.canteen.entity.Counter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CounterRepository extends JpaRepository<Counter, Long> {
    List<Counter> findAllByActiveTrue();
    Optional<Counter> findByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
}
