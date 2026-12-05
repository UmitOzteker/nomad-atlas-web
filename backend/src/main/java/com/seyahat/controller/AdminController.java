package com.seyahat.controller;

import com.seyahat.model.Comment;
import com.seyahat.model.TravelJournal;
import com.seyahat.security.AuthUser;
import com.seyahat.service.AdminService;
import com.seyahat.service.CommentService;
import com.seyahat.service.JournalService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Yönetim paneli API'si. Tüm adresler sadece ADMIN rolüne açık (bkz. SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final JournalService journalService;
    private final CommentService commentService;

    public AdminController(AdminService adminService, JournalService journalService, CommentService commentService) {
        this.adminService = adminService;
        this.journalService = journalService;
        this.commentService = commentService;
    }

    @GetMapping("/stats")
    public Map<String, Long> stats() {
        return adminService.stats();
    }

    @GetMapping("/users")
    public List<AdminService.UserSummary> users() {
        return adminService.users();
    }

    @PutMapping("/users/{id}/role")
    public AdminService.UserSummary changeRole(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                               @RequestBody Map<String, String> body) {
        return adminService.changeRole(me, id, body.get("role"));
    }

    @DeleteMapping("/users/{id}")
    public Map<String, String> deleteUser(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        adminService.deleteUser(me, id);
        return Map.of("message", "Kullanıcı ve tüm içerikleri silindi.");
    }

    @GetMapping("/journals")
    public List<TravelJournal> journals(@AuthenticationPrincipal AuthUser me) {
        return adminService.journals(me);
    }

    @DeleteMapping("/journals/{id}")
    public Map<String, String> deleteJournal(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        journalService.delete(me, id); // servis yöneticinin her günlüğü silmesine izin verir
        return Map.of("message", "Günlük silindi.");
    }

    @GetMapping("/comments")
    public List<Comment> comments() {
        return adminService.recentComments();
    }

    @DeleteMapping("/comments/{id}")
    public Map<String, String> deleteComment(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        commentService.delete(me, id);
        return Map.of("message", "Yorum silindi.");
    }
}
