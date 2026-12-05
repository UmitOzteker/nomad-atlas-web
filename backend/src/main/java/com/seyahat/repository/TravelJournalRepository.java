package com.seyahat.repository;

import com.seyahat.model.TravelJournal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TravelJournalRepository extends JpaRepository<TravelJournal, Long> {
    List<TravelJournal> findByUserId(Long userId);
    List<TravelJournal> findByIsPublicTrue();
    List<TravelJournal> findByCountryNameIgnoreCase(String countryName);
    List<TravelJournal> findAllByOrderByIdDesc();
    long countByUserId(Long userId);
    long countByIsPublicTrue();
    void deleteByUserId(Long userId);
}
