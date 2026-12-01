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
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of(
                "error", e.getClass().getSimpleName() + ": " + e.getMessage()
            ));
        }
    }
}