package com.seyahat.repository;

import com.seyahat.model.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByJournalIdOrderByCreatedAtDesc(Long journalId);
    List<Comment> findTop50ByOrderByCreatedAtDesc();
    long countByUserId(Long userId);

    // Birden çok günlüğün yorum sayıları tek sorguda: [journalId, count]
    @Query("select c.journal.id, count(c) from Comment c where c.journal.id in :ids group by c.journal.id")
    List<Object[]> countByJournalIds(@Param("ids") Collection<Long> ids);

    void deleteByJournalId(Long journalId);
    void deleteByUserId(Long userId);
    void deleteByJournalUserId(Long userId);
}
