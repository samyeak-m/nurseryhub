package com.nursery.nurseryhub.service;

import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nursery.nurseryhub.dto.SuperadminDTO;
import com.nursery.nurseryhub.dto.UserDTO;
import com.nursery.nurseryhub.entity.Superadmin;
import com.nursery.nurseryhub.entity.User;
import com.nursery.nurseryhub.enums.UserStatus;
import com.nursery.nurseryhub.repository.SuperadminRepository;
import com.nursery.nurseryhub.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class SuperadminService {

    private final SuperadminRepository superadminRepository;
    private final UserRepository userRepository;
    private final AesGcmCryptoService aesGcmCryptoService;
    private final EmailService emailService;

    // Authenticate by username or email. Returns DTO with session token info set.
    public SuperadminDTO authenticate(String identifier, String rawPassword) {
        Superadmin sa = superadminRepository.findByUsernameAndActiveTrue(identifier)
                .or(() -> superadminRepository.findByEmailAndActiveTrue(identifier))
                .orElseThrow(() -> new IllegalArgumentException("Invalid credentials"));

        if (!sa.getPassword().equals(rawPassword)) {
            throw new IllegalArgumentException("Invalid credentials");
        }

        // generate session token and expiry
        String token = UUID.randomUUID().toString();
        LocalDateTime expiresAt = LocalDateTime.now().plusHours(2);

        sa.setSessionToken(token);
        sa.setSessionExpiresAt(expiresAt);
        superadminRepository.save(sa);

        return toDTO(sa);
    }

    public void clearSession(Long id) {
        superadminRepository.findById(id).ifPresent(sa -> {
            sa.setSessionToken(null);
            sa.setSessionExpiresAt(null);
            superadminRepository.save(sa);
        });
    }

    public SuperadminDTO findById(Long id) {
        return superadminRepository.findById(id).map(this::toDTO)
                .orElseThrow(() -> new RuntimeException("Superadmin not found"));
    }

    private SuperadminDTO toDTO(Superadmin sa) {
        SuperadminDTO dto = new SuperadminDTO();
        dto.setId(sa.getId());
        dto.setUsername(sa.getUsername());
        dto.setEmail(sa.getEmail());
        dto.setFullName(sa.getFullName());
        dto.setSessionToken(sa.getSessionToken());
        dto.setSessionExpiresAt(sa.getSessionExpiresAt());
        return dto;
    }

    // Utility to create a new superadmin
    public SuperadminDTO create(String username, String email, String rawPassword, String fullName) {
        if (superadminRepository.findByUsernameAndActiveTrue(username).isPresent()
                || superadminRepository.findByEmailAndActiveTrue(email).isPresent()) {
            throw new IllegalArgumentException("username/email already exists");
        }
        Superadmin sa = new Superadmin();
        sa.setUsername(username);
        sa.setEmail(email);
        sa.setFullName(fullName);
        sa.setPassword(rawPassword);
        sa.setActive(true);
        sa = superadminRepository.save(sa);
        return toDTO(sa);
    }

    @Transactional
    public UserDTO createUser(UserDTO dto) {
        if (userRepository.existsByEmail(dto.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }

        User user = new User();
        user.setEmail(dto.getEmail());
        user.setFullName(dto.getFullName());
        user.setPhone(dto.getPhone());
        user.setAddress(dto.getAddress());
        user.setRole(dto.getRole());
        user.setAvatar(dto.getAvatar());
        user.setVerified(false);
        user.setDisplay(true);
        user.setStatus(UserStatus.pending);

        // Generate password setup token
        String token = UUID.randomUUID().toString();
        user.setPasswordSetupToken(token);
        user.setPasswordSetupExpiry(LocalDateTime.now().plusHours(24));

        user = userRepository.save(user);

        try {
            emailService.sendPasswordSetupEmail(dto.getEmail(), token, dto.getFullName());
        } catch (Exception e) {
            // Log error, but don't fail creation
        }

        return convertToUserDTO(user);
    }

    private UserDTO convertToUserDTO(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        dto.setPhone(user.getPhone());
        dto.setAddress(user.getAddress());
        dto.setRole(user.getRole());
        dto.setAvatar(user.getAvatar());
        dto.setVerified(user.getVerified());
        dto.setDisplay(user.getDisplay());
        dto.setStatus(user.getStatus().name());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setUpdatedAt(user.getUpdatedAt());
        return dto;
    }
}