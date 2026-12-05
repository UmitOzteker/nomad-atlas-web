package com.seyahat.config;

import com.seyahat.model.User;
import com.seyahat.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Uygulama açılırken yönetici hesabını hazırlar. Kayıt formundan kimse ADMIN olamaz;
 * ilk yönetici yalnızca sunucu ayarlarından (app.admin.*) gelir.
 * - Kullanıcı yoksa verilen şifreyle oluşturulur.
 * - Varsa rolü ADMIN yapılır, şifresine dokunulmaz.
 */
@Component
public class AdminInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String username;
    private final String password;
    private final String email;

    public AdminInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder,
                            @Value("${app.admin.username:}") String username,
                            @Value("${app.admin.password:}") String password,
                            @Value("${app.admin.email:}") String email) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.username = username.trim();
        this.password = password;
        this.email = email.trim();
    }

    @Override
    public void run(ApplicationArguments args) {
        if (username.isEmpty()) {
            log.info("app.admin.username tanımlı değil; yönetici hesabı oluşturulmadı.");
            return;
        }
        userRepository.findByUsername(username).ifPresentOrElse(existing -> {
            if (!"ADMIN".equals(existing.getRole())) {
                existing.setRole("ADMIN");
                userRepository.save(existing);
                log.info("'{}' kullanıcısı yönetici yapıldı.", username);
            }
        }, () -> {
            if (password == null || password.length() < 6) {
                log.warn("Yönetici '{}' oluşturulamadı: app.admin.password en az 6 karakter olmalı.", username);
                return;
            }
            User admin = new User();
            admin.setUsername(username);
            admin.setEmail(email.isEmpty() ? username + "@nomadatlas.local" : email);
            admin.setPassword(passwordEncoder.encode(password));
            admin.setRole("ADMIN");
            userRepository.save(admin);
            log.info("Yönetici hesabı '{}' oluşturuldu.", username);
        });
    }
}
