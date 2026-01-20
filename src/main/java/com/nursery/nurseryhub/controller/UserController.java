package com.nursery.nurseryhub.controller;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpSession;

import com.nursery.nurseryhub.dto.EncryptedPayload;
import com.nursery.nurseryhub.dto.UserDTO;
import com.nursery.nurseryhub.enums.UserRole;
import com.nursery.nurseryhub.service.utils.EncryptionUtils;
import com.nursery.nurseryhub.service.UserService;
import com.nursery.nurseryhub.service.utils.FileUploadService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class UserController {

    private final UserService userService;
    private final EncryptionUtils encryptionUtils;
    private final ObjectMapper objectMapper;
    private final FileUploadService fileUploadService;

    @GetMapping
    public ResponseEntity<EncryptedPayload> getAllUsers() {
        List<UserDTO> users = userService.findAll();
        return ResponseEntity.ok(encryptionUtils.encryptResponse(users));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EncryptedPayload> getUserById(@PathVariable Long id) {
        UserDTO user = userService.findById(id);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(user));
    }

    @GetMapping("/email/{email}")
    public ResponseEntity<EncryptedPayload> getUserByEmail(@PathVariable String email) {
        UserDTO user = userService.findByEmail(email);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(user));
    }

    @GetMapping("/role/{role}")
    public ResponseEntity<EncryptedPayload> getUsersByRole(@PathVariable UserRole role) {
        List<UserDTO> users = userService.findByRole(role);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(users));
    }

    @GetMapping("/me")
    public ResponseEntity<EncryptedPayload> getCurrentUser(HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(null);
        }
        UserDTO user = userService.findById(userId);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(user));
    }

    @PostMapping
    public ResponseEntity<?> createUser(@RequestBody EncryptedPayload encryptedPayload) {
        try {
            UserDTO dto = encryptionUtils.decryptRequest(encryptedPayload, UserDTO.class); // Use utility

            if (dto.getPassword() == null || dto.getPassword().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Password is required and cannot be empty"));
            }

            UserDTO created = userService.create(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(encryptionUtils.encryptResponse(created));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.badRequest().body(Map.of("error", iae.getMessage()));
        } catch (DataIntegrityViolationException dive) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email already exists or invalid data"));
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(encryptionUtils.encryptResponse(Map.of("error", "Invalid payload")));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody EncryptedPayload payload, HttpSession session) {
        try {
            UserDTO creds = encryptionUtils.decryptRequest(payload, UserDTO.class);
            UserDTO user = userService.authenticate(creds.getEmail(), creds.getPassword());
            // store minimal info in session
            session.setAttribute("userId", user.getId());
            session.setAttribute("userRole", user.getRole() == null ? null : user.getRole().name());
            return ResponseEntity.ok(encryptionUtils.encryptResponse(user));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Bad request"));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpSession session) {
        session.invalidate();
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Long id,
            @RequestBody EncryptedPayload encryptedPayload, HttpSession session) {
        Long sessionUserId = (Long) session.getAttribute("userId");
        if (sessionUserId == null || !sessionUserId.equals(id)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied"));
        }
        try {
            UserDTO dto = encryptionUtils.decryptRequest(encryptedPayload, UserDTO.class);
            UserDTO updated = userService.update(id, dto);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(updated));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Authentication failed"));
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(encryptionUtils.encryptResponse(Map.of("error", "Invalid payload")));
        }
    }

    @PutMapping(value = "/profile", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> updateProfile(@RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "image", required = false) MultipartFile image,
            HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Not logged in"));
        }

        UserDTO dto = encryptionUtils.decryptRequest(encryptedPayload, UserDTO.class);
        dto.setId(userId);

        // Handle file upload in controller
        if (image != null && !image.isEmpty()) {
            try {
                String avatarPath = fileUploadService.uploadImage(image, "avatars");
                dto.setAvatar(avatarPath); // Set the path in DTO
            } catch (IOException e) {
                return ResponseEntity.badRequest().body(Map.of("error", "Failed to upload image"));
            }
        }

        // Now pass DTO with path to service
        UserDTO updated = userService.updateProfile(userId, dto); // Remove MultipartFile from service method
        return ResponseEntity.ok(encryptionUtils.encryptResponse(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        try {
            userService.delete(id);
            return ResponseEntity.ok(Map.of("message", "User deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Failed to delete user"));
        }
    }

    @GetMapping("/verify")
    public ResponseEntity<?> verifyEmail(@RequestParam String token) {
        boolean success = userService.verifyEmail(token);
        if (success) {
            return ResponseEntity.ok(Map.of("message", "Email verified successfully. You can now log in."));
        } else {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid or expired verification token."));
        }
    }

    @PostMapping("/set-password")
    public ResponseEntity<?> setPassword(@RequestBody EncryptedPayload payload) {
        try {
            Object decrypted = encryptionUtils.decryptRequest(payload, Map.class);
            Map<String, String> data = objectMapper.convertValue(decrypted,
                    new TypeReference<Map<String, String>>() {
                    });

            String token = (String) data.get("token");
            String password = (String) data.get("password");

            if (password == null || password.trim().isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(encryptionUtils.encryptResponse(Map.of("error", "Password is required")));
            }

            boolean success = userService.setPasswordWithToken(token, password);
            if (success) {
                return ResponseEntity
                        .ok(encryptionUtils
                                .encryptResponse(Map.of("message", "Password set successfully. You can now log in.")));
            } else {
                return ResponseEntity.badRequest()
                        .body(encryptionUtils.encryptResponse(Map.of("error", "Invalid or expired token.")));
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(encryptionUtils.encryptResponse(Map.of("error", "Invalid request")));
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<EncryptedPayload> forgotPassword(@RequestBody EncryptedPayload payload) {
        try {
            Object decrypted = encryptionUtils.decryptRequest(payload, Map.class);
            Map<String, String> data = objectMapper.convertValue(decrypted,
                    new TypeReference<Map<String, String>>() {
                    });

            String email = data.get("email");
            if (email == null || email.trim().isEmpty()) {
                throw new IllegalArgumentException("Email is required");
            }
            boolean success = userService.forgotPassword(email);
            return ResponseEntity
                    .ok(encryptionUtils.encryptResponse(Map.of("message", "Password reset email sent successfully")));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.badRequest().body(encryptionUtils.encryptResponse(Map.of("error", iae.getMessage())));
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(encryptionUtils.encryptResponse(Map.of("error", "Failed to send reset email")));
        }
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody EncryptedPayload payload, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "Not logged in")));
        }

        try {
            Object decrypted = encryptionUtils.decryptRequest(payload, Map.class);
            Map<String, String> data = objectMapper.convertValue(decrypted, new TypeReference<Map<String, String>>() {
            });
            String oldPassword = data.get("oldPassword");
            String newPassword = data.get("newPassword");

            if (oldPassword == null || newPassword == null) {
                return ResponseEntity.badRequest()
                        .body(encryptionUtils.encryptResponse(Map.of("error", "Missing parameters")));
            }

            userService.changePassword(userId, oldPassword, newPassword);
            return ResponseEntity
                    .ok(encryptionUtils.encryptResponse(Map.of("message", "Password changed successfully")));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.badRequest().body(encryptionUtils.encryptResponse(Map.of("error", iae.getMessage())));
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(encryptionUtils.encryptResponse(Map.of("error", "Failed to change password")));
        }
    }
}