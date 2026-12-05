package com.seyahat.service;

import com.seyahat.model.TravelJournal;
import com.seyahat.model.TripPlan;
import com.seyahat.model.User;
import com.seyahat.repository.*;
import com.seyahat.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.*;

/** Kullanıcının kendi profili: istatistikler ve şifre değiştirme. */
@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final TravelJournalRepository journalRepository;
    private final TripPlanRepository planRepository;
    private final TodoItemRepository todoRepository;
    private final CommentRepository commentRepository;
    private final JournalLikeRepository likeRepository;
    private final PasswordEncoder passwordEncoder;

    public ProfileService(UserRepository userRepository, TravelJournalRepository journalRepository,
                          TripPlanRepository planRepository, TodoItemRepository todoRepository,
                          CommentRepository commentRepository, JournalLikeRepository likeRepository,
                          PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.journalRepository = journalRepository;
        this.planRepository = planRepository;
        this.todoRepository = todoRepository;
        this.commentRepository = commentRepository;
        this.likeRepository = likeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Map<String, Object> profile(AuthUser me) {
        User user = findUser(me);
        List<TravelJournal> journals = journalRepository.findByUserId(me.id());

        // Gezilen ülkeler: günlüklerdeki ülkeler, kaç günlük yazıldığıyla (çoktan aza)
        Map<String, Long> countries = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        Set<String> cities = new HashSet<>();
        for (TravelJournal j : journals) {
            if (j.getCountryName() != null && !j.getCountryName().isBlank()) {
                countries.merge(j.getCountryName().trim(), 1L, Long::sum);
            }
            if (j.getCity() != null && !j.getCity().isBlank()) {
                cities.add(j.getCity().trim().toLowerCase(Locale.forLanguageTag("tr")) + "|" + j.getCountryName());
            }
        }
        List<Map<String, Object>> countryList = countries.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
                .map(e -> Map.<String, Object>of("name", e.getKey(), "journals", e.getValue()))
                .toList();

        // Sıradaki yolculuk: bugünden sonraki en yakın tarihli plan
        LocalDate today = LocalDate.now();
        Optional<TripPlan> nextTrip = planRepository.findByUserId(me.id()).stream()
                .filter(p -> p.getPlannedDate() != null && !p.getPlannedDate().isBefore(today))
                .min(Comparator.comparing(TripPlan::getPlannedDate));

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("journals", journals.size());
        stats.put("publicJournals", journals.stream().filter(TravelJournal::isPublic).count());
        stats.put("countries", countries.size());
        stats.put("cities", cities.size());
        stats.put("plans", planRepository.countByUserId(me.id()));
        stats.put("todosTotal", todoRepository.countByTripPlanUserId(me.id()));
        stats.put("todosDone", todoRepository.countByTripPlanUserIdAndCompletedTrue(me.id()));
        stats.put("likesReceived", likeRepository.countByJournalUserId(me.id()));
        stats.put("likesGiven", likeRepository.countByUserId(me.id()));
        stats.put("commentsWritten", commentRepository.countByUserId(me.id()));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("user", Map.of("id", user.getId(), "username", user.getUsername(),
                "email", user.getEmail(), "role", user.getRole()));
        result.put("stats", stats);
        result.put("countries", countryList);
        result.put("nextTrip", nextTrip.map(p -> Map.of("id", p.getId(), "title", p.getTitle(),
                "targetCountry", p.getTargetCountry(), "plannedDate", p.getPlannedDate().toString())).orElse(null));
        return result;
    }

    public void changePassword(AuthUser me, String currentPassword, String newPassword) {
        User user = findUser(me);
        if (currentPassword == null || !passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mevcut şifre hatalı.");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Yeni şifre en az 6 karakter olmalı.");
        }
        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Yeni şifre eskisiyle aynı olamaz.");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    private User findUser(AuthUser me) {
        return userRepository.findById(me.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kullanıcı bulunamadı."));
    }
}
