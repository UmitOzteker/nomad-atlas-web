package com.seyahat.controller;

import com.seyahat.security.AuthUser;
import com.seyahat.service.ProfileService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Giriş yapan kullanıcının kendi profili. */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal AuthUser me) {
        return profileService.profile(me);
    }

    @PutMapping("/password")
    public Map<String, String> changePassword(@AuthenticationPrincipal AuthUser me,
                                              @RequestBody Map<String, String> body) {
        profileService.changePassword(me, body.get("currentPassword"), body.get("newPassword"));
        return Map.of("message", "Şifren güncellendi.");
    }
}
