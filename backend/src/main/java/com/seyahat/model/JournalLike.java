package com.seyahat.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Kullanıcı ↔ günlük arasındaki çoka-çok "beğeni" ilişkisi (journal_likes tablosu).
 * Aynı kullanıcı aynı günlüğü iki kez beğenemez (benzersiz kısıt).
 */
@Entity
@Table(name = "journal_likes",
       uniqueConstraints = @UniqueConstraint(name = "uk_like_user_journal", columnNames = {"user_id", "journal_id"}))
public class JournalLike {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(optional = false)
    @JoinColumn(name = "journal_id", nullable = false)
    private TravelJournal journal;

    private LocalDateTime createdAt = LocalDateTime.now();

    public JournalLike() {}

    public JournalLike(User user, TravelJournal journal) {
        this.user = user;
        this.journal = journal;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public TravelJournal getJournal() { return journal; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
