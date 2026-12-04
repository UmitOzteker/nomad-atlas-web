package com.seyahat.controller;

import com.seyahat.repository.TravelJournalRepository;
import com.seyahat.repository.UserRepository;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class HomeController {

    private final TravelJournalRepository journalRepository;
    private final UserRepository userRepository;

    public HomeController(TravelJournalRepository journalRepository, UserRepository userRepository) {
        this.journalRepository = journalRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/")
    public String home(Model model) {
        var publicJournals = journalRepository.findByIsPublicTrue();
        model.addAttribute("baslik", "NomadAtlas — Topluluk Gezi Vitrini");
        model.addAttribute("totalUsers", userRepository.count());
        model.addAttribute("totalJournals", publicJournals.size());
        model.addAttribute("journals", publicJournals);
        return "index";
    }
}