package com.nursery.nurseryhub.controller.superadmin;

import java.util.List;
import java.util.Map;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.constraints.NotBlank;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;

import com.nursery.nurseryhub.dto.EncryptedPayload;
import com.nursery.nurseryhub.dto.SuperadminDTO;
import com.nursery.nurseryhub.dto.UserDTO;
import com.nursery.nurseryhub.enums.UserRole;
import com.nursery.nurseryhub.service.SuperadminService;
import com.nursery.nurseryhub.service.UserService;
import com.nursery.nurseryhub.service.utils.FileUploadService;

import com.nursery.nurseryhub.dto.ShopDTO;
import com.nursery.nurseryhub.enums.BusinessModel;
import com.nursery.nurseryhub.service.ShopService;
import com.nursery.nurseryhub.service.utils.EncryptionUtils;
import com.nursery.nurseryhub.dto.SponsorDTO;
import com.nursery.nurseryhub.service.SponsorService;

import lombok.Data;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/superadmin")
@RequiredArgsConstructor
public class SuperAdminController {

    private final SuperadminService superadminService;
    private final UserService userService;
    private final ShopService shopService;
    private final EncryptionUtils encryptionUtils;
    private final SponsorService sponsorService;
    private final FileUploadService fileUploadService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req, HttpSession session) {
        try {
            SuperadminDTO dto = superadminService.authenticate(req.getIdentifier(), req.getPassword());
            session.setAttribute("superadminId", dto.getId());
            session.setAttribute("superadminToken", dto.getSessionToken());
            return ResponseEntity.ok(Map.of(
                    "id", dto.getId(),
                    "username", dto.getUsername(),
                    "email", dto.getEmail(),
                    "sessionToken", dto.getSessionToken(),
                    "sessionExpiresAt", dto.getSessionExpiresAt()));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpSession session) {
        Object idObj = session.getAttribute("superadminId");
        if (idObj instanceof Long) {
            superadminService.clearSession((Long) idObj);
        } else if (idObj instanceof Integer) {
            superadminService.clearSession(((Integer) idObj).longValue());
        }
        session.invalidate();
        return ResponseEntity.ok(Map.of("message", "logged out"));
    }

    @GetMapping("/me")
    public ResponseEntity<EncryptedPayload> me(HttpSession session) {
        Object idObj = session.getAttribute("superadminId");
        if (idObj == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        Long id = idObj instanceof Long ? (Long) idObj : ((Integer) idObj).longValue();
        SuperadminDTO dto = superadminService.findById(id);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(dto));
    }

    @GetMapping("/users")
    public ResponseEntity<EncryptedPayload> getAllUsers(HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        List<UserDTO> users = userService.findAll();
        return ResponseEntity.ok(encryptionUtils.encryptResponse(users));
    }

    @GetMapping("/users/buyers")
    public ResponseEntity<EncryptedPayload> getBuyers(HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        List<UserDTO> users = userService.findByRole(UserRole.BUYER);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(users));
    }

    @GetMapping("/users/sellers")
    public ResponseEntity<EncryptedPayload> getSellers(HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        List<UserDTO> users = userService.findByRole(UserRole.SELLER);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(users));
    }

    @PutMapping("/users/{id}/status")
    public ResponseEntity<EncryptedPayload> updateUserStatus(@PathVariable Long id,
            @RequestBody EncryptedPayload encryptedPayload,
            HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        try {
            @SuppressWarnings("unchecked")
            Map<String, String> body = (Map<String, String>) encryptionUtils.decryptRequest(encryptedPayload,
                    Map.class);
            String newStatus = body.get("status");
            if (!List.of("active", "inactive", "suspended", "pending").contains(newStatus)) {
                return ResponseEntity.badRequest()
                        .body(encryptionUtils.encryptResponse(Map.of("error", "invalid status")));
            }
            UserDTO user = userService.findById(id);
            user.setStatus(newStatus);
            userService.update(id, user);
            if ("active".equals(newStatus) && UserRole.SELLER.equals(user.getRole())) {
                List<ShopDTO> existingShops = shopService.findByOwnerId(user.getId());
                if (existingShops.isEmpty()) {
                    ShopDTO shopDTO = new ShopDTO();
                    shopDTO.setName(user.getFullName() + "'s Shop");
                    shopDTO.setDescription("Automatically created shop for seller " + user.getFullName());
                    shopDTO.setPhone(user.getPhone());
                    shopDTO.setEmail(user.getEmail());
                    shopDTO.setAddress(user.getAddress());
                    shopDTO.setBusinessModel(BusinessModel.B2C);
                    shopDTO.setOwnerId(user.getId());
                    shopService.create(shopDTO);
                }
            }
            return ResponseEntity.ok(encryptionUtils.encryptResponse(Map.of("message", "status updated")));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(encryptionUtils.encryptResponse(Map.of("error", e.getMessage())));
        }
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<EncryptedPayload> updateUser(@PathVariable Long id,
            @RequestBody EncryptedPayload encryptedPayload, HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        try {
            UserDTO dto = encryptionUtils.decryptRequest(encryptedPayload, UserDTO.class);
            UserDTO existing = userService.findById(id);
            if (existing == null) {
                return ResponseEntity.notFound().build();
            }

            if (dto.getFullName() != null) {
                existing.setFullName(dto.getFullName());
            }
            if (dto.getEmail() != null) {
                existing.setEmail(dto.getEmail());
            }

            if (dto.getVerified() != null) {
                existing.setVerified(dto.getVerified());
            }
            userService.update(id, existing);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(Map.of("message", "user updated")));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(encryptionUtils.encryptResponse(Map.of("error", e.getMessage())));
        }
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<EncryptedPayload> deleteUser(@PathVariable Long id, HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        userService.delete(id);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(Map.of("message", "user deleted")));
    }

    @PostMapping("/users")
    public ResponseEntity<EncryptedPayload> createUser(@RequestBody EncryptedPayload encryptedPayload,
            HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        try {
            UserDTO dto = encryptionUtils.decryptRequest(encryptedPayload, UserDTO.class);
            UserDTO created = superadminService.createUser(dto);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(created));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(encryptionUtils.encryptResponse(Map.of("error", e.getMessage())));
        }
    }

    @GetMapping("/sponsors")
    public ResponseEntity<EncryptedPayload> getAllSponsors(HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        List<SponsorDTO> sponsors = sponsorService.findAll();
        return ResponseEntity.ok(encryptionUtils.encryptResponse(sponsors));
    }

    @PostMapping(value = "/sponsors", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<EncryptedPayload> createSponsor(
            @RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "logo", required = false) MultipartFile logoFile,
            HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        try {
            SponsorDTO dto = encryptionUtils.decryptRequest(encryptedPayload, SponsorDTO.class);
            if (logoFile != null && !logoFile.isEmpty()) {
                String logoPath = fileUploadService.uploadImage(logoFile, "sponsors");
                dto.setLogo(logoPath);
            }
            SponsorDTO created = sponsorService.create(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(encryptionUtils.encryptResponse(created));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(encryptionUtils.encryptResponse(Map.of("error", e.getMessage())));
        }
    }

    @PutMapping(value = "/sponsors/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<EncryptedPayload> updateSponsor(@PathVariable Long id,
            @RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "logo", required = false) MultipartFile logoFile,
            HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        try {
            SponsorDTO dto = encryptionUtils.decryptRequest(encryptedPayload, SponsorDTO.class);
            SponsorDTO existing = sponsorService.findById(id);
            if (logoFile != null && !logoFile.isEmpty()) {
                String logoPath = fileUploadService.uploadImage(logoFile, "sponsors");
                dto.setLogo(logoPath);
            } else {
                dto.setLogo(existing.getLogo()); // Preserve existing logo if no new file
            }
            SponsorDTO updated = sponsorService.update(id, dto);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(updated));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(encryptionUtils.encryptResponse(Map.of("error", e.getMessage())));
        }
    }

    @DeleteMapping("/sponsors/{id}")
    public ResponseEntity<EncryptedPayload> deleteSponsor(@PathVariable Long id, HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        sponsorService.delete(id);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(Map.of("message", "sponsor deleted")));
    }

    @GetMapping("/sponsors/{id}")
    public ResponseEntity<EncryptedPayload> getSponsor(@PathVariable Long id, HttpSession session) {
        if (session.getAttribute("superadminId") == null) {
            return ResponseEntity.status(401)
                    .body(encryptionUtils.encryptResponse(Map.of("error", "not authenticated")));
        }
        SponsorDTO dto = sponsorService.findById(id);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(dto));
    }

    @Data
    private static class LoginRequest {
        @NotBlank
        private String identifier;
        @NotBlank
        private String password;
    }
}