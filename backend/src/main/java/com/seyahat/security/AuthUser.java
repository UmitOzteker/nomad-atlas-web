package com.seyahat.security;

/**
 * JWT doğrulandıktan sonra SecurityContext'e konan giriş yapmış kullanıcı bilgisi.
 * Controller'larda {@code @AuthenticationPrincipal AuthUser me} ile alınır.
 */
public record AuthUser(Long id, String username, String role) {

    public boolean isAdmin() {
        return "ADMIN".equals(role);
    }
}
