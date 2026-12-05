package com.seyahat.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import com.seyahat.repository.UserRepository;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Her istekte "Authorization: Bearer <token>" başlığını okur. Token geçerliyse kullanıcıyı
 * SecurityContext'e koyar; böylece SecurityConfig'teki kurallar ve @AuthenticationPrincipal çalışır.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            // Rol token'dan değil veritabanından okunur: yönetici bir kullanıcının rolünü değiştirir
            // ya da hesabı silerse bu, token süresi dolmadan hemen geçerli olur.
            jwtService.parse(header.substring(7))
                    .flatMap(claims -> userRepository.findById(claims.id()))
                    .map(u -> new AuthUser(u.getId(), u.getUsername(), u.getRole()))
                    .ifPresent(user -> {
                        var authority = new SimpleGrantedAuthority("ROLE_" + user.role());
                        var authentication = new UsernamePasswordAuthenticationToken(user, null, List.of(authority));
                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    });
        }
        chain.doFilter(request, response);
    }
}
