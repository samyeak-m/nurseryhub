package com.nursery.nurseryhub.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nursery.nurseryhub.dto.UserDTO;
import com.nursery.nurseryhub.entity.User;
import com.nursery.nurseryhub.enums.UserRole;
import com.nursery.nurseryhub.enums.UserStatus;
import com.nursery.nurseryhub.repository.UserRepository;
import com.nursery.nurseryhub.service.AesGcmCryptoService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private static final Logger logger = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final AesGcmCryptoService aesGcmCryptoService;
    private final EmailService emailService;

    public List<UserDTO> findAll() {
        return userRepository.findByDisplayTrue().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public UserDTO findById(Long id) {
        User user = userRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return convertToDTO(user);
    }

    public UserDTO findByEmail(String email) {
        User user = userRepository.findByEmailAndDisplayTrue(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return convertToDTO(user);
    }

    public List<UserDTO> findByRole(UserRole role) {
        return userRepository.findByRoleAndDisplayTrue(role).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public UserDTO create(UserDTO dto) {
        if (userRepository.existsByEmail(dto.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }

        User user = new User();
        updateEntity(user, dto);
        // Change: Set status to "pending" for both buyers and sellers upon signup
        user.setStatus(UserStatus.pending);
        user.setVerified(false);

        // Generate verification token
        String token = UUID.randomUUID().toString();
        user.setVerificationToken(token);
        user.setTokenExpiry(LocalDateTime.now().plusHours(24));

        user = userRepository.save(user);

        try {
            emailService.sendVerificationEmail(dto.getEmail(), token, dto.getFullName());
            logger.info("Verification email sent to {}", dto.getEmail());
        } catch (Exception e) {
            logger.error("Failed to send verification email to {}: {}", dto.getEmail(), e.getMessage());
            // Note: We still create the user, but log the error. In production, you might
            // want to handle this differently.
        }

        return convertToDTO(user);
    }

    @Transactional
    public UserDTO update(Long id, UserDTO dto) {
        User user = userRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        updateEntity(user, dto);
        user = userRepository.save(user);
        return convertToDTO(user);
    }

    @Transactional
    public UserDTO updateProfile(Long id, UserDTO dto) { // No MultipartFile
        User user = userRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Only update allowed fields
        if (dto.getFullName() != null)
            user.setFullName(dto.getFullName());
        if (dto.getPhone() != null)
            user.setPhone(dto.getPhone());
        if (dto.getAddress() != null)
            user.setAddress(dto.getAddress());
        if (dto.getAvatar() != null)
            user.setAvatar(dto.getAvatar());

        user.setUpdatedAt(LocalDateTime.now());
        user = userRepository.save(user);
        return convertToDTO(user);
    }

    @Transactional
    public void delete(Long id) {
        User user = userRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setDisplay(false);
        userRepository.save(user);
    }

    // Authenticate user by email and plain password (decrypt stored password and
    // compare)
    public UserDTO authenticate(String email, String password) {
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            throw new IllegalArgumentException("Invalid email");
        }
        User user = userOpt.get();
        if (!user.getDisplay()) {
            throw new IllegalArgumentException("Account is deleted");
        }
        if (!user.getVerified()) {
            throw new IllegalArgumentException("Please verify your email before logging in.");
        }

        if (!UserStatus.active.equals(user.getStatus())) {
            if (UserStatus.inactive.equals(user.getStatus())) {
                throw new IllegalArgumentException("Account is inactive");
            } else if (UserStatus.suspended.equals(user.getStatus())) {
                throw new IllegalArgumentException("Account is suspended");
            } else {
                throw new IllegalArgumentException("Account not active");
            }
        }
        String storedPassword = aesGcmCryptoService.decryptToJson(user.getPassword());
        if (storedPassword == null || !storedPassword.equals(password)) {
            throw new IllegalArgumentException("Invalid password");
        }
        return convertToDTO(user);
    }

    @Transactional
    public boolean verifyEmail(String token) {
        User user = userRepository.findByVerificationToken(token).orElse(null);
        if (user == null || user.getTokenExpiry().isBefore(LocalDateTime.now())) {
            return false;
        }

        if (user.getRole() == UserRole.BUYER) {
            user.setStatus(UserStatus.active);
        } // For sellers, status remains "pending"
        user.setVerified(true);
        user.setVerificationToken(null);
        user.setTokenExpiry(null);
        userRepository.save(user);
        return true;
    }

    @Transactional
    public boolean setPasswordWithToken(String token, String newPassword) {
        Optional<User> userOpt = userRepository.findByPasswordSetupToken(token);
        if (userOpt.isEmpty()) {
            return false;
        }
        User user = userOpt.get();
        if (user.getPasswordSetupExpiry().isBefore(LocalDateTime.now())) {
            return false; // Expired
        }
        // Set password
        String encrypted = aesGcmCryptoService.encryptJson(newPassword);
        user.setPassword(encrypted);
        user.setPasswordSetupToken(null);
        user.setPasswordSetupExpiry(null);
        user.setStatus(UserStatus.active);
        user.setVerified(true);
        userRepository.save(user);
        return true;
    }

    @Transactional
    public boolean forgotPassword(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (!user.getDisplay()) {
            throw new IllegalArgumentException("User not found");
        }
        // Generate token
        String token = UUID.randomUUID().toString();
        user.setPasswordSetupToken(token);
        user.setPasswordSetupExpiry(LocalDateTime.now().plusHours(24));
        userRepository.save(user);
        try {
            emailService.sendPasswordResetEmail(user.getEmail(), token, user.getFullName());
        } catch (Exception e) {
            logger.error("Failed to send password reset email", e);
            throw new RuntimeException("Failed to send email");
        }
        return true;
    }

    @Transactional
    public boolean changePassword(Long userId, String oldPassword, String newPassword) {
        if (userId == null)
            throw new IllegalArgumentException("Not authenticated");

        User user = userRepository.findByIdAndDisplayTrue(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // Verify current password
        String storedPassword = aesGcmCryptoService.decryptToJson(user.getPassword());
        if (storedPassword == null || !storedPassword.equals(oldPassword)) {
            throw new IllegalArgumentException("Current password is incorrect");
        }

        if (newPassword == null || newPassword.trim().isEmpty()) {
            throw new IllegalArgumentException("New password cannot be empty");
        }
        if (newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters");
        }

        String encrypted = aesGcmCryptoService.encryptJson(newPassword);
        user.setPassword(encrypted);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
        return true;
    }

    private void updateEntity(User entity, UserDTO dto) {
        if (dto.getEmail() != null) {
            entity.setEmail(dto.getEmail());
        }
        if (dto.getFullName() != null) {
            entity.setFullName(dto.getFullName());
        }
        if (dto.getPhone() != null) {
            entity.setPhone(dto.getPhone());
        }
        if (dto.getAddress() != null) {
            entity.setAddress(dto.getAddress());
        }
        if (dto.getRole() != null) {
            entity.setRole(dto.getRole());
        }
        if (dto.getAvatar() != null) {
            entity.setAvatar(dto.getAvatar());
        }
        if (dto.getVerified() != null) {
            entity.setVerified(dto.getVerified());
        }
        if (dto.getDisplay() != null) {
            entity.setDisplay(dto.getDisplay());
        }
        if (dto.getPassword() != null) {
            if (dto.getPassword().trim().isEmpty()) {
                throw new IllegalArgumentException("Password cannot be empty");
            }
            String encryptedPassword = aesGcmCryptoService.encryptJson(dto.getPassword());
            entity.setPassword(encryptedPassword);
        } else if (entity.getId() == null) {
            throw new IllegalArgumentException("Password is required for new users");
        }
        if (dto.getStatus() != null) {
            entity.setStatus(UserStatus.valueOf(dto.getStatus()));
        }
    }

    private UserDTO convertToDTO(User entity) {
        UserDTO dto = new UserDTO();
        dto.setId(entity.getId());
        dto.setEmail(entity.getEmail());
        dto.setFullName(entity.getFullName());
        dto.setPhone(entity.getPhone());
        dto.setAddress(entity.getAddress());
        dto.setRole(entity.getRole());
        dto.setAvatar(entity.getAvatar());
        dto.setVerified(entity.getVerified());
        dto.setDisplay(entity.getDisplay());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        dto.setStatus(entity.getStatus() != null ? entity.getStatus().name() : "active");
        // Password not set for security (remains null)
        return dto;
    }

    public ResponseEntity<?> updateStatus(Long id, String newStatus) {
        User user = userRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (!List.of("active", "inactive", "suspended", "pending").contains(newStatus)) {
            return ResponseEntity.badRequest().body(Map.of("error", "invalid status"));
        }
        user.setStatus(UserStatus.valueOf(newStatus));
        userRepository.save(user);
        return ResponseEntity.ok().build();
    }
}