package com.seyahat.service;

import com.seyahat.model.TravelJournal;
import com.seyahat.model.User;
import com.seyahat.repository.CommentRepository;
import com.seyahat.repository.TravelJournalRepository;
import com.seyahat.repository.UserRepository;
import com.seyahat.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Seyahat günlüklerinin iş kuralları: herkes herkese açık olanları görür, sadece sahibi değiştirebilir. */
@Service
public class JournalService {

    private final TravelJournalRepository journalRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;

    public JournalService(TravelJournalRepository journalRepository,
                          CommentRepository commentRepository,
                          UserRepository userRepository) {
        this.journalRepository = journalRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
    }

    public List<TravelJournal> publicJournals() {
        return journalRepository.findByIsPublicTrue();
    }

    public List<TravelJournal> myJournals(AuthUser me) {
        return journalRepository.findByUserId(me.id());
    }

    public TravelJournal create(AuthUser me, TravelJournal journal) {
        User owner = userRepository.findById(me.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kullanıcı bulunamadı."));
        journal.setId(null);
        journal.setUser(owner); // sahip, istemcinin gönderdiği değer değil token'daki kullanıcıdır
        return journalRepository.save(journal);
    }

    public TravelJournal update(AuthUser me, Long id, TravelJournal updated) {
        TravelJournal journal = findOwned(me, id);
        journal.setTitle(updated.getTitle());
        journal.setCountryName(updated.getCountryName());
        journal.setCity(updated.getCity());
        journal.setNotes(updated.getNotes());
        journal.setPhotoUrl(updated.getPhotoUrl());
        journal.setVisitDate(updated.getVisitDate());
        journal.setPublic(updated.isPublic());
        return journalRepository.save(journal);
    }

    @Transactional
    public void delete(AuthUser me, Long id) {
        TravelJournal journal = findOwned(me, id);
        commentRepository.deleteByJournalId(journal.getId()); // önce bağlı yorumlar (yabancı anahtar)
        journalRepository.delete(journal);
    }

    /** Günlüğü getirir; giriş yapan kullanıcı sahibi ya da yönetici değilse 403 fırlatır. */
    public TravelJournal findOwned(AuthUser me, Long id) {
        TravelJournal journal = journalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Günlük bulunamadı."));
        if (!isOwner(me, journal) && !me.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu günlük sana ait değil.");
        }
        return journal;
    }

    static boolean isOwner(AuthUser me, TravelJournal journal) {
        return me != null && journal.getUser() != null && me.id().equals(journal.getUser().getId());
    }
}
