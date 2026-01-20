package com.nursery.nurseryhub.service;

import java.util.List;
import org.springframework.stereotype.Service;
import lombok.RequiredArgsConstructor;
import com.nursery.nurseryhub.dto.SponsorDTO;
import com.nursery.nurseryhub.entity.Sponsor;
import com.nursery.nurseryhub.repository.SponsorRepository;

@Service
@RequiredArgsConstructor
public class SponsorService {
    private final SponsorRepository sponsorRepository;

    public List<SponsorDTO> findAll() {
        return sponsorRepository.findAll().stream().map(this::toDTO).toList();
    }

    public SponsorDTO findById(Long id) {
        return sponsorRepository.findById(id).map(this::toDTO)
                .orElseThrow(() -> new RuntimeException("Sponsor not found"));
    }

    public SponsorDTO create(SponsorDTO dto) {
        Sponsor s = new Sponsor();
        s.setName(dto.getName());
        s.setType(dto.getType());
        s.setLogo(dto.getLogo());
        s.setDescription(dto.getDescription());
        s.setWebsite(dto.getWebsite());
        s = sponsorRepository.save(s);
        return toDTO(s);
    }

    public SponsorDTO update(Long id, SponsorDTO dto) {
        Sponsor s = sponsorRepository.findById(id).orElseThrow(() -> new RuntimeException("Sponsor not found"));
        s.setName(dto.getName());
        s.setType(dto.getType());
        s.setLogo(dto.getLogo());
        s.setDescription(dto.getDescription());
        s.setWebsite(dto.getWebsite());
        s = sponsorRepository.save(s);
        return toDTO(s);
    }

    public void delete(Long id) {
        sponsorRepository.deleteById(id);
    }

    private SponsorDTO toDTO(Sponsor s) {
        SponsorDTO dto = new SponsorDTO();
        dto.setId(s.getId());
        dto.setName(s.getName());
        dto.setType(s.getType());
        dto.setLogo(s.getLogo());
        dto.setDescription(s.getDescription());
        dto.setWebsite(s.getWebsite());
        return dto;
    }
}
