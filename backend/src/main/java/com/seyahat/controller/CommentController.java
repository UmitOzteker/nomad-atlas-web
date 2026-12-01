package com.seyahat.controller;

import com.seyahat.model.Comment;
import com.seyahat.model.TravelJournal;
import com.seyahat.model.User;
import com.seyahat.repository.CommentRepository;
import com.seyahat.repository.TravelJournalRepository;
import com.seyahat.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/comments")
public class CommentController {

    private final CommentRepository commentRepository;
    private final UserRepository userRepository;
    private final TravelJournalRepository journalRepository;

    public CommentController(CommentRepository commentRepository,
                             UserRepository userRepository,
                             TravelJournalRepository journalRepository) {
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
        this.journalRepository = journalRepository;
    }

    // Bir günlüğe ait yorumları getir
    @GetMapping("/journal/{journalId}")
    public List<Comment> getCommentsByJournal(@PathVariable Long journalId) {
        return commentRepository.findByJournalIdOrderByCreatedAtDesc(journalId);
    }

    // Günlüğe yorum ekle
    @PostMapping
    public ResponseEntity<?> addComment(@RequestParam Long userId,
                                        @RequestParam Long journalId,
                                        @RequestBody Map<String, String> body) {
        User user = userRepository.findById(userId).orElse(null);
        TravelJournal journal = journalRepository.findById(journalId).orElse(null);

        if (user == null || journal == null) {
            return ResponseEntity.status(404).body(Map.of("error", "Kullanıcı veya günlük bulunamadı."));
        }

        Comment comment = new Comment();
        comment.setContent(body.get("content"));
        comment.setUser(user);
        comment.setJournal(journal);
        return ResponseEntity.ok(commentRepository.save(comment));
    }

    // Yorumu sil
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteComment(@PathVariable Long id) {
        if (!commentRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        commentRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Yorum silindi."));
    }
}