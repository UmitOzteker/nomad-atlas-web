package com.seyahat.controller;

import com.seyahat.service.CountryService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/countries")
public class CountryController {

    private final CountryService countryService;

    public CountryController(CountryService countryService) {
        this.countryService = countryService;
    }

    @GetMapping("/{name}")
    public ResponseEntity<?> getCountry(@PathVariable String name) {
        try {
            Object countryData = countryService.getCountryByName(name);
            return ResponseEntity.ok(countryData);
        } catch (Exception e) {
            return ResponseEntity.status(404).body(Map.of("error", "Ülke bulunamadı: " + name));
        }
    }
}