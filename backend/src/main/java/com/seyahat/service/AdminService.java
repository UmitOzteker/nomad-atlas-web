package com.seyahat.service;

import com.seyahat.model.Comment;
import com.seyahat.model.TravelJournal;
import com.seyahat.model.User;
import com.seyahat.repository.*;
import com.seyahat.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Yönetici işlemleri. /api/admin/** adreslerine SecurityConfig sadece ADMIN rolünü geçirir;
 * burada ayrıca yöneticinin kendi hesabını silmesi / yetkisini düşürmesi engellenir.
 */
@Service
public class AdminService {

    private static final Set<String> ROLES = Set.of("USER", "ADMIN");

    private final UserRepository userRepository;
    private final TravelJournalRepository journalRepository;
    private final CommentRepository commentRepository;
    private final JournalLikeRepository likeRepository;
    private final TripPlanRepository planRepository;
    private final TodoItemRepository todoRepository;
    private final JournalService journalService;

    public AdminService(UserRepository userRepository, TravelJournalRepository journalRepository,
                        CommentRepository commentRepository, JournalLikeRepository likeRepository,
                        TripPlanRepository planRepository, TodoItemRepository todoRepository,
                        JournalService journalService) {
        this.userRepository = userRepository;
        this.journalRepository = journalRepository;
        this.commentRepository = commentRepository;
        this.likeRepository = likeRepository;
        this.planRepository = planRepository;
        this.todoRepository = todoRepository;
        this.journalService = journalService;
    }

    /** Yönetim panelinde listelenen kullanıcı özeti (şifre asla dönmez). */
    public record UserSummary(Long id, String username, String email, String role,
                              long journalCount, long planCount, long commentCount) {}

    public Map<String, Long> stats() {
        return Map.of(
                "users", userRepository.count(),
                "journals", journalRepository.count(),
                "publicJournals", journalRepository.countByIsPublicTrue(),
                "comments", commentRepository.count(),
                "likes", likeRepository.count(),
                "plans", planRepository.count());
    }

    public List<UserSummary> users() {
        return userRepository.findAll().stream()
                .map(u -> new UserSummary(u.getId(), u.getUsername(), u.getEmail(), u.getRole(),
                        journalRepository.countByUserId(u.getId()),
                        planRepository.countByUserId(u.getId()),
                        commentRepository.countByUserId(u.getId())))
                .toList();
    }

    public UserSummary changeRole(AuthUser me, Long userId, String role) {
        String newRole = role == null ? "" : role.trim().toUpperCase();
        if (!ROLES.contains(newRole)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Geçersiz rol. USER ya da ADMIN olmalı.");
        }
        if (me.id().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kendi rolünü değiştiremezsin.");
        }
        User user = findUser(userId);
        user.setRole(newRole);
        userRepository.save(user);
        return users().stream().filter(s -> s.id().equals(userId)).findFirst().orElseThrow();
    }

    /** Kullanıcıyı ve ona bağlı her şeyi siler (yabancı anahtar sırasıyla). */
    @Transactional
    public void deleteUser(AuthUser me, Long userId) {
        if (me.id().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kendi hesabını buradan silemezsin.");
        }
        User user = findUser(userId);
        likeRepository.deleteByUserId(userId);            // kullanıcının verdiği beğeniler
        likeRepository.deleteByJournalUserId(userId);     // günlüklerine gelen beğeniler
        commentRepository.deleteByUserId(userId);         // yazdığı yorumlar
        commentRepository.deleteByJournalUserId(userId);  // günlüklerine yazılan yorumlar
        journalRepository.deleteByUserId(userId);
        todoRepository.deleteByTripPlanUserId(userId);
        planRepository.deleteByUserId(userId);
        userRepository.delete(user);
    }

    /** Gizliler dahil tüm günlükler, en yeni önce. */
    public List<TravelJournal> journals(AuthUser me) {
        return journalService.withCounts(me, journalRepository.findAllByOrderByIdDesc());
    }

    public List<Comment> recentComments() {
        return commentRepository.findTop50ByOrderByCreatedAtDesc();
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kullanıcı bulunamadı."));
    }
}
