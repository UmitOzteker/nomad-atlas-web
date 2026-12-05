package com.seyahat.controller;

import com.seyahat.model.Comment;
import com.seyahat.security.AuthUser;
import com.seyahat.service.CommentService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/comments")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    // Bir günlüğün yorumları (herkese açık günlüklerde giriş gerekmez)
    @GetMapping("/journal/{journalId}")
    public List<Comment> getCommentsByJournal(@AuthenticationPrincipal AuthUser me, @PathVariable Long journalId) {
        return commentService.forJournal(me, journalId);
    }

    // Yorum ekle (yazar token'daki kullanıcı)
    @PostMapping
    public Comment addComment(@AuthenticationPrincipal AuthUser me,
                              @RequestParam Long journalId,
                              @RequestBody Map<String, String> body) {
        return commentService.add(me, journalId, body.get("content"));
    }

    // Yorumu sil (yazarı, günlüğün sahibi ya da yönetici)
    @DeleteMapping("/{id}")
    public Map<String, String> deleteComment(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        commentService.delete(me, id);
        return Map.of("message", "Yorum silindi.");
    }
}
