package com.seyahat.service;

import com.seyahat.model.User;
import com.seyahat.repository.UserRepository;
import com.seyahat.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/** Kayıt ve giriş işlemleri; başarılı olunca istemciye JWT ve kullanıcı özeti döner. */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public Map<String, Object> register(User user) {
        if (isBlank(user.getUsername()) || isBlank(user.getEmail()) || isBlank(user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kullanıcı adı, e-posta ve şifre zorunludur.");
        }
        if (user.getPassword().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Şifre en az 6 karakter olmalıdır.");
        }
        if (userRepository.existsByUsername(user.getUsername())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bu kullanıcı adı zaten alınmış.");
        }
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bu e-posta zaten kayıtlı.");
        }
        user.setId(null);      // istemcinin mevcut bir kaydın üzerine yazmasını engelle
        user.setRole("USER");  // istemci kendine ADMIN rolü veremez
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return session(userRepository.save(user));
    }

    public Map<String, Object> login(String username, String password) {
        User user = userRepository.findByUsername(username == null ? "" : username)
                .filter(u -> password != null && passwordEncoder.matches(password, u.getPassword()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Kullanıcı adı veya şifre hatalı."));
        return session(user);
    }

    private Map<String, Object> session(User user) {
        return Map.of(
                "token", jwtService.generateToken(user),
                "user", Map.of(
                        "id", user.getId(),
                        "username", user.getUsername(),
                        "email", user.getEmail(),
                        "role", user.getRole()));
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
