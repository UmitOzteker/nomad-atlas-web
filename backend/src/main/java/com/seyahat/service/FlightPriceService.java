package com.seyahat.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Travelpayouts (Aviasales Data API, ücretsiz) üzerinden bir rota için bulunan en düşük
 * gidiş-dönüş fiyatını getirir. Fiyatlar Aviasales kullanıcılarının son ~48 saatte
 * yaptığı aramalardan önbelleklenmiştir; anlık rezervasyon fiyatı değildir.
 */
@Service
public class FlightPriceService {

    private static final String BASE_URL = "https://api.travelpayouts.com/aviasales/v3/prices_for_dates";
    private static final Duration CACHE_TTL = Duration.ofHours(1);

    private final RestClient restClient = RestClient.create();
    private final ObjectMapper objectMapper;
    private final String token;
    private final Map<String, CacheEntry> cache = new ConcurrentHashMap<>();

    private record CacheEntry(Instant fetchedAt, Optional<Map<String, Object>> value) {}

    public FlightPriceService(ObjectMapper objectMapper,
                              @Value("${travelpayouts.token:}") String token) {
        this.objectMapper = objectMapper;
        this.token = token == null ? "" : token.trim();
    }

    public boolean isConfigured() {
        return !token.isEmpty();
    }

    /**
     * @param origin         IATA kodu, ör. SAW (çağıran doğrulamış olmalı)
     * @param destination    IATA kodu, ör. FCO
     * @param departureMonth YYYY-MM
     * @param returnMonth    YYYY-MM
     */
    public Optional<Map<String, Object>> findCheapest(String origin, String destination,
                                                      String departureMonth, String returnMonth) throws Exception {
        String key = origin + "-" + destination + "-" + departureMonth + "-" + returnMonth;
        CacheEntry cached = cache.get(key);
        if (cached != null && cached.fetchedAt().plus(CACHE_TTL).isAfter(Instant.now())) {
            return cached.value();
        }

        URI uri = URI.create(BASE_URL
                + "?origin=" + origin
                + "&destination=" + destination
                + "&departure_at=" + departureMonth
                + "&return_at=" + returnMonth
                + "&one_way=false&sorting=price&limit=1&currency=try");

        String body = restClient.get()
                .uri(uri)
                .header("X-Access-Token", token)
                .header("Accept", "application/json")
                .retrieve()
                .body(String.class);

        JsonNode first = objectMapper.readTree(body).path("data").path(0);
        Optional<Map<String, Object>> result = Optional.empty();
        if (first.hasNonNull("price")) {
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("price", first.path("price").asLong());
            out.put("currency", "TRY");
            out.put("airline", first.path("airline").asText(""));
            out.put("originAirport", first.path("origin_airport").asText(""));
            out.put("destinationAirport", first.path("destination_airport").asText(""));
            out.put("departureAt", first.path("departure_at").asText(""));
            out.put("returnAt", first.path("return_at").asText(""));
            out.put("transfers", first.path("transfers").asInt(0));
            String link = first.path("link").asText("");
            out.put("bookingUrl", link.isEmpty() ? "" : "https://www.aviasales.com" + link);
            result = Optional.of(out);
        }

        cache.put(key, new CacheEntry(Instant.now(), result));
        return result;
    }
}
