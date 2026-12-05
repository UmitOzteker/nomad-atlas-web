package com.seyahat;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

// Kimlik doğrulama JWT ile yapıldığı için Spring'in varsayılan bellek-içi kullanıcısı kapatıldı
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class SeyahatApplication {
    public static void main(String[] args) {
        SpringApplication.run(SeyahatApplication.class, args);
    }
}
