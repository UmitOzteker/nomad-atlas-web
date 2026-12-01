package com.seyahat.controller;

import com.seyahat.model.TodoItem;
import com.seyahat.model.TripPlan;
import com.seyahat.repository.TodoItemRepository;
import com.seyahat.repository.TripPlanRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/todos")
public class TodoItemController {

    private final TodoItemRepository todoRepository;
    private final TripPlanRepository tripPlanRepository;

    public TodoItemController(TodoItemRepository todoRepository, TripPlanRepository tripPlanRepository) {
        this.todoRepository = todoRepository;
        this.tripPlanRepository = tripPlanRepository;
    }

    // Bir seyahat planına ait yapılacakları getir
    @GetMapping("/plan/{planId}")
    public List<TodoItem> getTodosByPlan(@PathVariable Long planId) {
        return todoRepository.findByTripPlanId(planId);
    }

    // Plana yeni yapılacak madde ekle
    @PostMapping
    public ResponseEntity<?> addTodo(@RequestParam Long planId, @RequestBody Map<String, String> body) {
        TripPlan plan = tripPlanRepository.findById(planId).orElse(null);
        if (plan == null) {
            return ResponseEntity.status(404).body(Map.of("error", "Seyahat planı bulunamadı."));
        }
        TodoItem item = new TodoItem();
        item.setTask(body.get("task"));
        item.setTripPlan(plan);
        return ResponseEntity.ok(todoRepository.save(item));
    }

    // Yapıldı / Yapılmadı durumunu tersine çevir (Toggle)
    @PutMapping("/{id}/toggle")
    public ResponseEntity<?> toggleTodo(@PathVariable Long id) {
        return todoRepository.findById(id).map(item -> {
            item.setCompleted(!item.isCompleted());
            return ResponseEntity.ok(todoRepository.save(item));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Maddeyi sil
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTodo(@PathVariable Long id) {
        if (!todoRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        todoRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Madde silindi."));
    }
}