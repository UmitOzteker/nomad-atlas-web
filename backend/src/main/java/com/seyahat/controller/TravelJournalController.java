package com.seyahat.controller;

import com.seyahat.model.TravelJournal;
import com.seyahat.model.User;
import com.seyahat.repository.TravelJournalRepository;
import com.seyahat.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/journals")
public class TravelJournalController {

    private final TravelJournalRepository journalRepository;
    private final UserRepository userRepository;

    public TravelJournalController(TravelJournalRepository journalRepository, UserRepository userRepository) {
        this.journalRepository = journalRepository;
        this.userRepository = userRepository;
    }

    // Herkese açık günlükleri listele (READ)
    @GetMapping("/public")
    public List<TravelJournal> getPublicJournals() {
        return journalRepository.findByIsPublicTrue();
    }

    // Belirli bir kullanıcının günlüklerini listele (READ)
    @GetMapping("/user/{userId}")
    public List<TravelJournal> getUserJournals(@PathVariable Long userId) {
        return journalRepository.findByUserId(userId);
    }

    // Yeni günlük ekle (CREATE)
    @PostMapping
    public ResponseEntity<?> createJournal(@RequestParam Long userId, @RequestBody TravelJournal journal) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("error", "Kullanıcı bulunamadı."));
        }
        journal.setUser(user);
        return ResponseEntity.ok(journalRepository.save(journal));
    }

    // Günlüğü güncelle (UPDATE)
    @PutMapping("/{id}")
    public ResponseEntity<?> updateJournal(@PathVariable Long id, @RequestBody TravelJournal updated) {
        return journalRepository.findById(id).map(journal -> {
            journal.setTitle(updated.getTitle());
            journal.setCountryName(updated.getCountryName());
            journal.setCity(updated.getCity());
            journal.setNotes(updated.getNotes());
            journal.setPhotoUrl(updated.getPhotoUrl());
            journal.setVisitDate(updated.getVisitDate());
            journal.setPublic(updated.isPublic());
            return ResponseEntity.ok(journalRepository.save(journal));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Günlüğü sil (DELETE)
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteJournal(@PathVariable Long id) {
        if (!journalRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        journalRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Günlük silindi."));
    }
}