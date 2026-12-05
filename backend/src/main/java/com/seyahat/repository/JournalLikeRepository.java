package com.seyahat.repository;

import com.seyahat.model.JournalLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface JournalLikeRepository extends JpaRepository<JournalLike, Long> {

    Optional<JournalLike> findByUserIdAndJournalId(Long userId, Long journalId);

    long countByJournalId(Long journalId);

    long countByUserId(Long userId);

    // Kullanıcının günlüklerine gelen toplam beğeni
    long countByJournalUserId(Long userId);

    // Birden çok günlüğün beğeni sayıları tek sorguda: [journalId, count]
    @Query("select l.journal.id, count(l) from JournalLike l where l.journal.id in :ids group by l.journal.id")
    List<Object[]> countByJournalIds(@Param("ids") Collection<Long> ids);

    // Kullanıcının bu günlüklerden hangilerini beğendiği
    @Query("select l.journal.id from JournalLike l where l.user.id = :userId and l.journal.id in :ids")
    List<Long> findLikedJournalIds(@Param("userId") Long userId, @Param("ids") Collection<Long> ids);

    void deleteByJournalId(Long journalId);

    void deleteByUserId(Long userId);

    void deleteByJournalUserId(Long userId);
}
