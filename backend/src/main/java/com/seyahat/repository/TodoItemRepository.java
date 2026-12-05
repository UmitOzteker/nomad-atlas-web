package com.seyahat.repository;

import com.seyahat.model.TodoItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TodoItemRepository extends JpaRepository<TodoItem, Long> {
    List<TodoItem> findByTripPlanId(Long tripPlanId);
    long countByTripPlanUserId(Long userId);
    long countByTripPlanUserIdAndCompletedTrue(Long userId);
    void deleteByTripPlanId(Long tripPlanId);
    void deleteByTripPlanUserId(Long userId);
}
