package com.seyahat.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "travel_journals")
public class TravelJournal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String countryName;

    private String city;

    @Column(length = 2000)
    private String notes;

    private String photoUrl;
    private LocalDate visitDate;
    private boolean isPublic = true;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Veritabanında sütun değil; listelenirken servis katmanı doldurur
    @Transient
    private long likeCount;
    @Transient
    private boolean likedByMe;
    @Transient
    private long commentCount;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getCountryName() { return countryName; }
    public void setCountryName(String countryName) { this.countryName = countryName; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public LocalDate getVisitDate() { return visitDate; }
    public void setVisitDate(LocalDate visitDate) { this.visitDate = visitDate; }
    public boolean isPublic() { return isPublic; }
    // React "isPublic" gönderir, JSON çıktısındaki ad "public"; ikisi de kabul edilir
    @JsonAlias("isPublic")
    public void setPublic(boolean aPublic) { isPublic = aPublic; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public long getLikeCount() { return likeCount; }
    public void setLikeCount(long likeCount) { this.likeCount = likeCount; }
    public boolean isLikedByMe() { return likedByMe; }
    public void setLikedByMe(boolean likedByMe) { this.likedByMe = likedByMe; }
    public long getCommentCount() { return commentCount; }
    public void setCommentCount(long commentCount) { this.commentCount = commentCount; }
}
