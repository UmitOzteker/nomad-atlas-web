package com.seyahat.repository;

import com.seyahat.model.TripPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TripPlanRepository extends JpaRepository<TripPlan, Long> {
    List<TripPlan> findByUserId(Long userId);
    long countByUserId(Long userId);
    void deleteByUserId(Long userId);
}
