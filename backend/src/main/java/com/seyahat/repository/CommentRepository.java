package com.seyahat.repository;

import com.seyahat.model.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByJournalIdOrderByCreatedAtDesc(Long journalId);

    void deleteByJournalId(Long journalId);
}