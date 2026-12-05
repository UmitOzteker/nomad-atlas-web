package com.seyahat.service;

import com.seyahat.model.TodoItem;
import com.seyahat.model.TripPlan;
import com.seyahat.model.User;
import com.seyahat.repository.TodoItemRepository;
import com.seyahat.repository.TripPlanRepository;
import com.seyahat.repository.UserRepository;
import com.seyahat.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Seyahat planları ve plana bağlı yapılacaklar listesi. Planlar kişiseldir: sadece sahibi görür ve değiştirir. */
@Service
public class TripPlanService {

    private final TripPlanRepository planRepository;
    private final TodoItemRepository todoRepository;
    private final UserRepository userRepository;

    public TripPlanService(TripPlanRepository planRepository,
                           TodoItemRepository todoRepository,
                           UserRepository userRepository) {
        this.planRepository = planRepository;
        this.todoRepository = todoRepository;
        this.userRepository = userRepository;
    }

    // ---- Planlar ----

    public List<TripPlan> myPlans(AuthUser me) {
        return planRepository.findByUserId(me.id());
    }

    public TripPlan create(AuthUser me, TripPlan plan) {
        User owner = userRepository.findById(me.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kullanıcı bulunamadı."));
        validate(plan);
        plan.setId(null);
        plan.setTitle(plan.getTitle().trim());
        plan.setTargetCountry(plan.getTargetCountry().trim());
        plan.setUser(owner);
        return planRepository.save(plan);
    }

    public TripPlan update(AuthUser me, Long id, TripPlan updated) {
        TripPlan plan = findOwned(me, id); // önce sahiplik (403), sonra içerik (400)
        validate(updated);
        plan.setTitle(updated.getTitle().trim());
        plan.setTargetCountry(updated.getTargetCountry().trim());
        plan.setPlannedDate(updated.getPlannedDate());
        return planRepository.save(plan);
    }

    @Transactional
    public void delete(AuthUser me, Long id) {
        TripPlan plan = findOwned(me, id);
        todoRepository.deleteByTripPlanId(plan.getId()); // önce bağlı maddeler (yabancı anahtar)
        planRepository.delete(plan);
    }

    // Plan adı ve hedef ülke zorunlu; boş gelirse veritabanı hatası yerine anlaşılır 400 dön
    private static void validate(TripPlan plan) {
        if (plan.getTitle() == null || plan.getTitle().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Plan adı boş olamaz.");
        }
        if (plan.getTargetCountry() == null || plan.getTargetCountry().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hedef ülke seçmelisin.");
        }
    }

    // ---- Yapılacaklar ----

    public List<TodoItem> todos(AuthUser me, Long planId) {
        return todoRepository.findByTripPlanId(findOwned(me, planId).getId());
    }

    public TodoItem addTodo(AuthUser me, Long planId, String task) {
        if (task == null || task.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Madde boş olamaz.");
        }
        TodoItem item = new TodoItem();
        item.setTask(task.trim());
        item.setTripPlan(findOwned(me, planId));
        return todoRepository.save(item);
    }

    public TodoItem toggleTodo(AuthUser me, Long todoId) {
        TodoItem item = findOwnedTodo(me, todoId);
        item.setCompleted(!item.isCompleted());
        return todoRepository.save(item);
    }

    public void deleteTodo(AuthUser me, Long todoId) {
        todoRepository.delete(findOwnedTodo(me, todoId));
    }

    // ---- Sahiplik kontrolleri ----

    private TripPlan findOwned(AuthUser me, Long id) {
        TripPlan plan = planRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Seyahat planı bulunamadı."));
        boolean owner = plan.getUser() != null && me.id().equals(plan.getUser().getId());
        if (!owner && !me.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu plan sana ait değil.");
        }
        return plan;
    }

    private TodoItem findOwnedTodo(AuthUser me, Long todoId) {
        TodoItem item = todoRepository.findById(todoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Madde bulunamadı."));
        findOwned(me, item.getTripPlan().getId());
        return item;
    }
}
