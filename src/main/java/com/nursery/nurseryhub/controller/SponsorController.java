package com.nursery.nurseryhub.controller;

import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;
import com.nursery.nurseryhub.dto.SponsorDTO;
import com.nursery.nurseryhub.service.SponsorService;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SponsorController {
    private final SponsorService sponsorService;

    @GetMapping("/sponsors")
    public ResponseEntity<List<SponsorDTO>> getSponsors() {
        List<SponsorDTO> sponsors = sponsorService.findAll();
        return ResponseEntity.ok(sponsors);
    }
}
