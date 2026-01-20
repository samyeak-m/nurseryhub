package com.nursery.nurseryhub.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nursery.nurseryhub.entity.Superadmin;

public interface SuperadminRepository extends JpaRepository<Superadmin, Long> {
    Optional<Superadmin> findByUsernameAndActiveTrue(String username);

    Optional<Superadmin> findByEmailAndActiveTrue(String email);

    Optional<Superadmin> findBySessionToken(String token);
}