package com.seyahat.config;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/**
 * Servislerden fırlatılan ResponseStatusException'ları {"error": "..."} biçiminde döndürür;
 * React tarafı hata mesajını hep aynı alandan okur.
 * Sadece REST controller'lara uygulanır; Thymeleaf sayfaları (HomeController) kendi 404 sayfasını gösterir.
 */
@RestControllerAdvice(annotations = RestController.class)
public class ApiExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handle(ResponseStatusException ex) {
        String message = ex.getReason() != null ? ex.getReason() : "İstek işlenemedi.";
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("error", message));
    }
}
