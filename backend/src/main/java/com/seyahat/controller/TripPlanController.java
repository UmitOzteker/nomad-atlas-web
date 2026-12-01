package com.seyahat.controller;

import com.seyahat.model.TripPlan;
import com.seyahat.model.User;
import com.seyahat.repository.TripPlanRepository;
import com.seyahat.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/plans")
public class TripPlanController {

    private final TripPlanRepository tripPlanRepository;
    private final UserRepository userRepository;

    public TripPlanController(TripPlanRepository tripPlanRepository, UserRepository userRepository) {
        this.tripPlanRepository = tripPlanRepository;
        this.userRepository = userRepository;
    }

    // Kullanıcının seyahat planlarını listele
    @GetMapping("/user/{userId}")
    public List<TripPlan> getUserPlans(@PathVariable Long userId) {
        return tripPlanRepository.findByUserId(userId);
    }

    // Yeni seyahat planı oluştur
    @PostMapping
    public ResponseEntity<?> createPlan(@RequestParam Long userId, @RequestBody TripPlan plan) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("error", "Kullanıcı bulunamadı."));
        }
        plan.setUser(user);
        return ResponseEntity.ok(tripPlanRepository.save(plan));
    }

    // Seyahat planını sil
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePlan(@PathVariable Long id) {
        if (!tripPlanRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        tripPlanRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Seyahat planı silindi."));
    }
}