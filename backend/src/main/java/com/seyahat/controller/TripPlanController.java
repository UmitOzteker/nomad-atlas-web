package com.seyahat.controller;

import com.seyahat.model.TripPlan;
import com.seyahat.security.AuthUser;
import com.seyahat.service.TripPlanService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/plans")
public class TripPlanController {

    private final TripPlanService planService;

    public TripPlanController(TripPlanService planService) {
        this.planService = planService;
    }

    // Kullanıcının kendi planları — READ
    @GetMapping("/me")
    public List<TripPlan> getMyPlans(@AuthenticationPrincipal AuthUser me) {
        return planService.myPlans(me);
    }

    // Yeni plan — CREATE
    @PostMapping
    public TripPlan createPlan(@AuthenticationPrincipal AuthUser me, @RequestBody TripPlan plan) {
        return planService.create(me, plan);
    }

    // Planı güncelle — UPDATE
    @PutMapping("/{id}")
    public TripPlan updatePlan(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                               @RequestBody TripPlan plan) {
        return planService.update(me, id, plan);
    }

    // Planı ve maddelerini sil — DELETE
    @DeleteMapping("/{id}")
    public Map<String, String> deletePlan(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        planService.delete(me, id);
        return Map.of("message", "Seyahat planı silindi.");
    }
}
