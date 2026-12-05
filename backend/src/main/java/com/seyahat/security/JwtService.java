package com.seyahat.security;

import com.seyahat.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

/**
 * JWT üretir ve doğrular. Token HMAC-SHA256 ile imzalanır; içinde kullanıcı id'si (subject),
 * kullanıcı adı ve rolü bulunur. İmza anahtarı app.jwt.secret ayarından okunur.
 */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    private final SecretKey key;
    private final Duration lifetime;

    public JwtService(@Value("${app.jwt.secret:}") String secret,
                      @Value("${app.jwt.expiration-hours:24}") long expirationHours) {
        this.key = buildKey(secret);
        this.lifetime = Duration.ofHours(expirationHours);
    }

    private static SecretKey buildKey(String secret) {
        byte[] bytes = secret == null ? new byte[0] : secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            // Anahtar tanımlı değilse rastgele üret: uygulama çalışır ama yeniden başlatınca
            // önceki oturumlar geçersiz olur. Kalıcı anahtar için JWT_SECRET (en az 32 karakter) verin.
            log.warn("app.jwt.secret tanımlı değil ya da 32 karakterden kısa; geçici rastgele anahtar kullanılıyor.");
            bytes = new byte[32];
            new SecureRandom().nextBytes(bytes);
        }
        return Keys.hmacShaKeyFor(bytes);
    }

    public String generateToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("username", user.getUsername())
                .claim("role", user.getRole())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(lifetime)))
                .signWith(key)
                .compact();
    }

    /** İmzası geçerli ve süresi dolmamış token'dan kullanıcıyı çıkarır; aksi halde boş döner. */
    public Optional<AuthUser> parse(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            return Optional.of(new AuthUser(
                    Long.valueOf(claims.getSubject()),
                    claims.get("username", String.class),
                    claims.get("role", String.class)));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
