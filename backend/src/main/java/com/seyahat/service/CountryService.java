package com.seyahat.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Service
public class CountryService {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public CountryService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        HttpClient httpClient = HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.ALWAYS)
                .build();

        this.restClient = RestClient.builder()
                .requestFactory(new JdkClientHttpRequestFactory(httpClient))
                .defaultHeader("Accept", "application/json")
                .build();
    }

    public Object getCountryByName(String name) throws Exception {
        String encoded = URLEncoder.encode(name.trim(), StandardCharsets.UTF_8).replace("+", "%20");
        URI uri = URI.create("https://geocoding-api.open-meteo.com/v1/search?name=" + encoded
                + "&count=20&language=tr&format=json");

        String body = restClient.get()
                .uri(uri)
                .retrieve()
                .body(String.class);

        JsonNode root = objectMapper.readTree(body);
        JsonNode resultsNode = root.path("results");

        if (!resultsNode.isArray() || resultsNode.isEmpty()) {
            return Map.of("results", List.of());
        }

        List<JsonNode> allResults = new ArrayList<>();
        resultsNode.forEach(allResults::add);

        List<JsonNode> countries = allResults.stream()
                .filter(n -> n.path("feature_code").asText("").startsWith("PCL"))
                .toList();

        if (!countries.isEmpty()) {
            return Map.of("results", countries);
        }

        allResults.sort(Comparator.comparingLong(n -> -n.path("population").asLong(0)));

        List<JsonNode> majorCities = allResults.stream()
                .filter(n -> n.path("population").asLong(0) >= 20000)
                .limit(6)
                .toList();

        List<JsonNode> finalResults = majorCities.isEmpty()
                ? allResults.stream().limit(3).toList()
                : majorCities;

        return Map.of("results", finalResults);
    }
}