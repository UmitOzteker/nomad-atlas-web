package com.seyahat.controller;

import com.seyahat.repository.UserRepository;
import com.seyahat.service.CommentService;
import com.seyahat.service.JournalService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;

/** Thymeleaf ile sunucu tarafında render edilen sayfalar (vitrin ve günlük detayı). */
@Controller
public class HomeController {

    private final JournalService journalService;
    private final CommentService commentService;
    private final UserRepository userRepository;
    private final String frontendUrl;

    public HomeController(JournalService journalService, CommentService commentService,
                          UserRepository userRepository,
                          @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.journalService = journalService;
        this.commentService = commentService;
        this.userRepository = userRepository;
        this.frontendUrl = frontendUrl;
    }

    // Tüm şablonlarda kullanılan React uygulaması adresi
    @ModelAttribute("frontendUrl")
    public String frontendUrl() {
        return frontendUrl;
    }

    // Canlıda "/" React uygulamasıdır; vitrin "/vitrin" adresinden açılır (yerelde ikisi de çalışır)
    @GetMapping({"/", "/vitrin"})
    public String home(Model model) {
        var publicJournals = journalService.publicJournals(null);
        publicJournals.sort((a, b) -> Long.compare(b.getId(), a.getId())); // en yeni önce
        model.addAttribute("baslik", "NomadAtlas — Topluluk Gezi Vitrini");
        model.addAttribute("totalUsers", userRepository.count());
        model.addAttribute("totalJournals", publicJournals.size());
        model.addAttribute("journals", publicJournals);
        return "index";
    }

    // Herkese açık tek günlük; gizliyse ya da yoksa 404 sayfası (error/404.html)
    @GetMapping("/gunluk/{id}")
    public String journal(@PathVariable Long id, Model model) {
        model.addAttribute("journal", journalService.publicJournal(id));
        model.addAttribute("comments", commentService.forJournal(null, id));
        return "journal";
    }
}
