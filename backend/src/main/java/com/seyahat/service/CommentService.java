package com.seyahat.service;

import com.seyahat.model.Comment;
import com.seyahat.model.TravelJournal;
import com.seyahat.model.User;
import com.seyahat.repository.CommentRepository;
import com.seyahat.repository.TravelJournalRepository;
import com.seyahat.repository.UserRepository;
import com.seyahat.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Yorum kuralları: herkese açık günlüklere giriş yapan herkes yorum yazabilir.
 * Bir yorumu yazan kişi, günlüğün sahibi ya da yönetici silebilir.
 */
@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final TravelJournalRepository journalRepository;
    private final UserRepository userRepository;

    public CommentService(CommentRepository commentRepository,
                          TravelJournalRepository journalRepository,
                          UserRepository userRepository) {
        this.commentRepository = commentRepository;
        this.journalRepository = journalRepository;
        this.userRepository = userRepository;
    }

    /** me null olabilir (giriş yapmamış ziyaretçi); gizli günlüklerin yorumlarını sadece sahibi görür. */
    public List<Comment> forJournal(AuthUser me, Long journalId) {
        TravelJournal journal = visibleJournal(me, journalId);
        return commentRepository.findByJournalIdOrderByCreatedAtDesc(journal.getId());
    }

    public Comment add(AuthUser me, Long journalId, String content) {
        if (content == null || content.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Yorum boş olamaz.");
        }
        if (content.length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Yorum en fazla 1000 karakter olabilir.");
        }
        TravelJournal journal = visibleJournal(me, journalId);
        User author = userRepository.findById(me.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kullanıcı bulunamadı."));
        Comment comment = new Comment();
        comment.setContent(content.trim());
        comment.setUser(author);
        comment.setJournal(journal);
        return commentRepository.save(comment);
    }

    public void delete(AuthUser me, Long id) {
        Comment comment = commentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Yorum bulunamadı."));
        boolean isAuthor = comment.getUser() != null && me.id().equals(comment.getUser().getId());
        boolean isJournalOwner = JournalService.isOwner(me, comment.getJournal());
        if (!isAuthor && !isJournalOwner && !me.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu yorumu silme yetkin yok.");
        }
        commentRepository.delete(comment);
    }

    private TravelJournal visibleJournal(AuthUser me, Long journalId) {
        TravelJournal journal = journalRepository.findById(journalId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Günlük bulunamadı."));
        if (!journal.isPublic() && !JournalService.isOwner(me, journal) && (me == null || !me.isAdmin())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Günlük bulunamadı.");
        }
        return journal;
    }
}
