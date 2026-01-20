package com.nursery.nurseryhub.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.nursery.nurseryhub.entity.Sponsor;

public interface SponsorRepository extends JpaRepository<Sponsor, Long> {
    List<Sponsor> findByType(String type);
}
