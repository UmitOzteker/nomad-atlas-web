package com.seyahat.controller;

import com.seyahat.model.TravelJournal;
import com.seyahat.security.AuthUser;
import com.seyahat.service.JournalService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/journals")
public class TravelJournalController {

    private final JournalService journalService;

    public TravelJournalController(JournalService journalService) {
        this.journalService = journalService;
    }

    // Herkese açık günlükler (giriş gerekmez; giriş yapılmışsa "beğendim" bilgisi de gelir) — READ
    @GetMapping("/public")
    public List<TravelJournal> getPublicJournals(@AuthenticationPrincipal AuthUser me) {
        return journalService.publicJournals(me);
    }

    // En çok beğenilen herkese açık günlükler — READ
    @GetMapping("/popular")
    public List<TravelJournal> getPopularJournals(@AuthenticationPrincipal AuthUser me,
                                                  @RequestParam(defaultValue = "5") int limit) {
        return journalService.popular(me, limit);
    }

    // Giriş yapan kullanıcının kendi günlükleri (gizliler dahil) — READ
    @GetMapping("/me")
    public List<TravelJournal> getMyJournals(@AuthenticationPrincipal AuthUser me) {
        return journalService.myJournals(me);
    }

    // Yeni günlük — CREATE (sahibi token'daki kullanıcı)
    @PostMapping
    public TravelJournal createJournal(@AuthenticationPrincipal AuthUser me, @RequestBody TravelJournal journal) {
        return journalService.create(me, journal);
    }

    // Günlüğü güncelle — UPDATE (sadece sahibi)
    @PutMapping("/{id}")
    public TravelJournal updateJournal(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                       @RequestBody TravelJournal updated) {
        return journalService.update(me, id, updated);
    }

    // Günlüğü sil — DELETE (sadece sahibi ya da yönetici)
    @DeleteMapping("/{id}")
    public Map<String, String> deleteJournal(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        journalService.delete(me, id);
        return Map.of("message", "Günlük silindi.");
    }

    // Beğen / beğeniyi geri al
    @PostMapping("/{id}/like")
    public Map<String, Object> toggleLike(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return journalService.toggleLike(me, id);
    }
}
