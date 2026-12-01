package com.seyahat.service;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class CountryService {

    private final RestClient restClient;

    public CountryService() {
        this.restClient = RestClient.builder()
                .baseUrl("https://restcountries.com/v3.1")
                .build();
    }

    public Object getCountryByName(String name) {
        return restClient.get()
                .uri("/name/{name}?fields=name,capital,currencies,flags,region,population", name)
                .retrieve()
                .body(Object.class);
    }
}