package com.seyahat.service;

import com.seyahat.model.JournalLike;
import com.seyahat.model.TravelJournal;
import com.seyahat.model.User;
import com.seyahat.repository.CommentRepository;
import com.seyahat.repository.JournalLikeRepository;
import com.seyahat.repository.TravelJournalRepository;
import com.seyahat.repository.UserRepository;
import com.seyahat.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Seyahat günlüklerinin iş kuralları: herkes herkese açık olanları görür, sadece sahibi değiştirebilir. */
@Service
public class JournalService {

    private final TravelJournalRepository journalRepository;
    private final CommentRepository commentRepository;
    private final JournalLikeRepository likeRepository;
    private final UserRepository userRepository;

    public JournalService(TravelJournalRepository journalRepository,
                          CommentRepository commentRepository,
                          JournalLikeRepository likeRepository,
                          UserRepository userRepository) {
        this.journalRepository = journalRepository;
        this.commentRepository = commentRepository;
        this.likeRepository = likeRepository;
        this.userRepository = userRepository;
    }

    /** me null olabilir (giriş yapmamış ziyaretçi). */
    public List<TravelJournal> publicJournals(AuthUser me) {
        return withCounts(me, journalRepository.findByIsPublicTrue());
    }

    public List<TravelJournal> myJournals(AuthUser me) {
        return withCounts(me, journalRepository.findByUserId(me.id()));
    }

    /** En çok beğenilen herkese açık günlükler (eşitlikte en yenisi önce). */
    public List<TravelJournal> popular(AuthUser me, int limit) {
        return publicJournals(me).stream()
                .filter(j -> j.getLikeCount() > 0)
                .sorted(Comparator.comparingLong(TravelJournal::getLikeCount).reversed()
                        .thenComparing(TravelJournal::getId, Comparator.reverseOrder()))
                .limit(Math.max(1, Math.min(limit, 20)))
                .toList();
    }

    /** Herkese açık tek günlük (Thymeleaf detay sayfası için); yoksa ya da gizliyse 404. */
    public TravelJournal publicJournal(Long id) {
        TravelJournal journal = journalRepository.findById(id)
                .filter(TravelJournal::isPublic)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Günlük bulunamadı."));
        return withCounts(null, List.of(journal)).get(0);
    }

    public TravelJournal create(AuthUser me, TravelJournal journal) {
        validate(journal);
        User owner = userRepository.findById(me.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kullanıcı bulunamadı."));
        journal.setId(null);
        journal.setUser(owner); // sahip, istemcinin gönderdiği değer değil token'daki kullanıcıdır
        return journalRepository.save(journal);
    }

    public TravelJournal update(AuthUser me, Long id, TravelJournal updated) {
        TravelJournal journal = findOwned(me, id); // önce sahiplik (403), sonra içerik (400)
        validate(updated);
        journal.setTitle(updated.getTitle());
        journal.setCountryName(updated.getCountryName());
        journal.setCity(updated.getCity());
        journal.setNotes(updated.getNotes());
        journal.setPhotoUrl(updated.getPhotoUrl());
        journal.setVisitDate(updated.getVisitDate());
        journal.setPublic(updated.isPublic());
        return withCounts(me, List.of(journalRepository.save(journal))).get(0);
    }

    @Transactional
    public void delete(AuthUser me, Long id) {
        TravelJournal journal = findOwned(me, id);
        // Önce bağlı kayıtlar (yabancı anahtar): yorumlar ve beğeniler
        commentRepository.deleteByJournalId(journal.getId());
        likeRepository.deleteByJournalId(journal.getId());
        journalRepository.delete(journal);
    }

    /** Beğeniyi aç/kapat. Kişi kendi günlüğünü de beğenebilir; gizli günlükleri sadece sahibi görür. */
    @Transactional
    public Map<String, Object> toggleLike(AuthUser me, Long journalId) {
        TravelJournal journal = journalRepository.findById(journalId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Günlük bulunamadı."));
        if (!journal.isPublic() && !isOwner(me, journal) && !me.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Günlük bulunamadı.");
        }
        boolean liked;
        var existing = likeRepository.findByUserIdAndJournalId(me.id(), journalId);
        if (existing.isPresent()) {
            likeRepository.delete(existing.get());
            liked = false;
        } else {
            User user = userRepository.findById(me.id())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kullanıcı bulunamadı."));
            likeRepository.save(new JournalLike(user, journal));
            liked = true;
        }
        return Map.of("liked", liked, "likeCount", likeRepository.countByJournalId(journalId));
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

    /** Beğeni ve yorum sayılarını (ve kullanıcının beğenip beğenmediğini) toplu sorgularla doldurur. */
    public List<TravelJournal> withCounts(AuthUser me, List<TravelJournal> journals) {
        if (journals.isEmpty()) return journals;
        List<Long> ids = journals.stream().map(TravelJournal::getId).toList();
        Map<Long, Long> likes = toCountMap(likeRepository.countByJournalIds(ids));
        Map<Long, Long> comments = toCountMap(commentRepository.countByJournalIds(ids));
        Set<Long> likedByMe = me == null ? Set.of() : new HashSet<>(likeRepository.findLikedJournalIds(me.id(), ids));
        for (TravelJournal j : journals) {
            j.setLikeCount(likes.getOrDefault(j.getId(), 0L));
            j.setCommentCount(comments.getOrDefault(j.getId(), 0L));
            j.setLikedByMe(likedByMe.contains(j.getId()));
        }
        return journals;
    }

    private static Map<Long, Long> toCountMap(List<Object[]> rows) {
        Map<Long, Long> map = new HashMap<>();
        for (Object[] row : rows) map.put((Long) row[0], (Long) row[1]);
        return map;
    }

    private static void validate(TravelJournal journal) {
        if (journal.getTitle() == null || journal.getTitle().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Günlük başlığı boş olamaz.");
        }
        if (journal.getCountryName() == null || journal.getCountryName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ülke seçmelisin.");
        }
    }

    static boolean isOwner(AuthUser me, TravelJournal journal) {
        return me != null && journal.getUser() != null && me.id().equals(journal.getUser().getId());
    }
}
