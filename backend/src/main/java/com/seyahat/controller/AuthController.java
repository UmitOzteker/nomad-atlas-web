package com.seyahat.controller;

import com.seyahat.model.User;
import com.seyahat.security.AuthUser;
import com.seyahat.service.AuthService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // Kayıt ol → { token, user }
    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody User user) {
        return authService.register(user);
    }

    // Giriş yap → { token, user }
    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> credentials) {
        return authService.login(credentials.get("username"), credentials.get("password"));
    }

    // Token hâlâ geçerli mi? (React açılışta oturumu doğrulamak için çağırır; token yoksa 401)
    @GetMapping("/me")
    public AuthUser me(@AuthenticationPrincipal AuthUser me) {
        return me;
    }
}
