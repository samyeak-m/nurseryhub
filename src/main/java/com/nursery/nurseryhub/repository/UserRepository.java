package com.nursery.nurseryhub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.nursery.nurseryhub.entity.User;
import com.nursery.nurseryhub.enums.UserRole;
import com.nursery.nurseryhub.enums.UserStatus;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    List<User> findByDisplayTrue();

    Optional<User> findByIdAndDisplayTrue(Long id);

    Optional<User> findByEmailAndDisplayTrue(String email);

    Optional<User> findByEmail(String email);

    List<User> findByRoleAndDisplayTrue(UserRole role);

    boolean existsByEmail(String email);

    List<User> findByDisplayTrueAndStatus(UserStatus status);

    List<User> findByRoleAndDisplayTrueAndStatus(UserRole role, UserStatus status);

    Optional<User> findByVerificationToken(String token);

    Optional<User> findByPasswordSetupToken(String token);
}