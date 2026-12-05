package com.seyahat.controller;

import com.seyahat.model.TodoItem;
import com.seyahat.security.AuthUser;
import com.seyahat.service.TripPlanService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/todos")
public class TodoItemController {

    private final TripPlanService planService;

    public TodoItemController(TripPlanService planService) {
        this.planService = planService;
    }

    // Plana ait yapılacaklar (sadece planın sahibi)
    @GetMapping("/plan/{planId}")
    public List<TodoItem> getTodosByPlan(@AuthenticationPrincipal AuthUser me, @PathVariable Long planId) {
        return planService.todos(me, planId);
    }

    // Plana madde ekle
    @PostMapping
    public TodoItem addTodo(@AuthenticationPrincipal AuthUser me, @RequestParam Long planId,
                            @RequestBody Map<String, String> body) {
        return planService.addTodo(me, planId, body.get("task"));
    }

    // Yapıldı / yapılmadı
    @PutMapping("/{id}/toggle")
    public TodoItem toggleTodo(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return planService.toggleTodo(me, id);
    }

    // Maddeyi sil
    @DeleteMapping("/{id}")
    public Map<String, String> deleteTodo(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        planService.deleteTodo(me, id);
        return Map.of("message", "Madde silindi.");
    }
}
