package com.seyahat.controller;

import com.seyahat.service.FlightPriceService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/flights")
public class FlightPriceController {

    private static final Pattern IATA = Pattern.compile("^[A-Z]{3}$");
    private static final Pattern MONTH = Pattern.compile("^\\d{4}-(0[1-9]|1[0-2])$");

    private final FlightPriceService flightPriceService;

    public FlightPriceController(FlightPriceService flightPriceService) {
        this.flightPriceService = flightPriceService;
    }

    // Örnek: /api/flights/cheapest?origin=SAW&destination=FCO&departureMonth=2027-01&returnMonth=2027-01
    @GetMapping("/cheapest")
    public ResponseEntity<?> cheapest(@RequestParam String origin,
                                      @RequestParam String destination,
                                      @RequestParam String departureMonth,
                                      @RequestParam String returnMonth) {
        String from = origin.trim().toUpperCase();
        String to = destination.trim().toUpperCase();
        if (!IATA.matcher(from).matches() || !IATA.matcher(to).matches()
                || !MONTH.matcher(departureMonth).matches() || !MONTH.matcher(returnMonth).matches()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Geçersiz rota veya tarih."));
        }
        if (!flightPriceService.isConfigured()) {
            return ResponseEntity.status(503).body(Map.of("error", "Uçuş fiyat servisi yapılandırılmamış."));
        }

        try {
            return flightPriceService.findCheapest(from, to, departureMonth, returnMonth)
                    .<ResponseEntity<?>>map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.noContent().build());
        } catch (Exception e) {
            return ResponseEntity.status(502).body(Map.of("error", "Fiyat servisine ulaşılamadı."));
        }
    }
}
