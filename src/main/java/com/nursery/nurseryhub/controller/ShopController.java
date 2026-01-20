package com.nursery.nurseryhub.controller;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.nursery.nurseryhub.dto.EncryptedPayload;
import com.nursery.nurseryhub.dto.ShopDTO;
import com.nursery.nurseryhub.enums.BusinessModel;
import com.nursery.nurseryhub.enums.UserRole;
import com.nursery.nurseryhub.service.ShopService;
import com.nursery.nurseryhub.service.utils.EncryptionUtils;
import com.nursery.nurseryhub.service.utils.FileUploadService;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/shops")
@RequiredArgsConstructor
public class ShopController {

    private final ShopService shopService;
    private final EncryptionUtils encryptionUtils;
    private final FileUploadService fileUploadService;

    @GetMapping
    public ResponseEntity<List<ShopDTO>> getAllShops() {
        return ResponseEntity.ok(shopService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ShopDTO> getShopById(@PathVariable Long id) {
        return ResponseEntity.ok(shopService.findById(id));
    }

    @GetMapping("/owner/{ownerId}")
    public ResponseEntity<List<ShopDTO>> getShopsByOwnerId(@PathVariable Long ownerId) {
        return ResponseEntity.ok(shopService.findByOwnerId(ownerId));
    }

    @GetMapping("/business-model/{businessModel}")
    public ResponseEntity<List<ShopDTO>> getShopsByBusinessModel(@PathVariable BusinessModel businessModel) {
        return ResponseEntity.ok(shopService.findByBusinessModel(businessModel));
    }

    @PostMapping
    public ResponseEntity<ShopDTO> createShop(@RequestBody ShopDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(shopService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ShopDTO> updateShop(@PathVariable Long id, @RequestBody ShopDTO dto) {
        return ResponseEntity.ok(shopService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteShop(@PathVariable Long id) {
        shopService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private Long requireSeller(HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        Object roleObj = session.getAttribute("userRole");

        if (userId == null)
            throw new IllegalArgumentException("not logged in");
        if (roleObj instanceof UserRole role && role != UserRole.SELLER) {
            throw new IllegalArgumentException("not seller");
        }
        return userId;
    }

    /**
     * Encrypted "branches" API for the logged-in seller.
     * Leaves existing /api/shops/* endpoints unchanged.
     */
    @GetMapping("/my")
    public ResponseEntity<?> myBranches(HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(shopService.findByOwnerId(sellerId)));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Failed to load branches"));
        }
    }

    @PostMapping(value = "/my", consumes = { "multipart/form-data" })
    public ResponseEntity<?> createMyBranch(
            @RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "file", required = false) MultipartFile file,
            @RequestPart(value = "qrcodeFile", required = false) MultipartFile qrcodeFile,
            HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            ShopDTO dto = encryptionUtils.decryptRequest(encryptedPayload, ShopDTO.class);

            // If main image present, store and set image path
            if (file != null && !file.isEmpty()) {
                String path = fileUploadService.uploadImage(file, "shops");
                dto.setImage(path);
            }

            // If QR file present, store and set qrcode path
            if (qrcodeFile != null && !qrcodeFile.isEmpty()) {
                String qrPath = fileUploadService.uploadImage(qrcodeFile, "shops/qrcodes");
                dto.setQrcode(qrPath);
            }

            // Note: frontend will send empty string "" for dto.image or dto.qrcode when
            // user requested removal.
            // Because updateEntity only updates when dto.getImage()/getQrcode() != null, we
            // treat "" as explicit clear.

            // enforce owner from session
            dto.setOwnerId(sellerId);

            ShopDTO created = shopService.create(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(encryptionUtils.encryptResponse(created));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (IOException ioe) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Upload failed"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid payload"));
        }
    }

    @PutMapping(value = "/my/{id}", consumes = { MediaType.MULTIPART_FORM_DATA_VALUE })
    public ResponseEntity<?> updateMyBranch(
            @PathVariable Long id,
            @RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "file", required = false) MultipartFile file,
            @RequestPart(value = "qrcodeFile", required = false) MultipartFile qrcodeFile,
            HttpSession session) {
        try {
            Long sellerId = requireSeller(session);

            ShopDTO existing = shopService.findById(id);
            if (existing.getOwnerId() == null || !existing.getOwnerId().equals(sellerId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Not your branch"));
            }

            ShopDTO dto = encryptionUtils.decryptRequest(encryptedPayload, ShopDTO.class);

            // If file present, store and set image path
            if (file != null && !file.isEmpty()) {
                String path = fileUploadService.uploadImage(file, "shops");
                dto.setImage(path);
            }

            // If QR file present, store and set qrcode path
            if (qrcodeFile != null && !qrcodeFile.isEmpty()) {
                String qrPath = fileUploadService.uploadImage(qrcodeFile, "shops/qrcodes");
                dto.setQrcode(qrPath);
            }

            dto.setOwnerId(sellerId);

            ShopDTO updated = shopService.update(id, dto);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(updated));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (IOException ioe) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Upload failed"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid payload"));
        }
    }

    @DeleteMapping("/my/{id}")
    public ResponseEntity<?> deleteMyBranch(@PathVariable Long id, HttpSession session) {
        try {
            Long sellerId = requireSeller(session);

            ShopDTO existing = shopService.findById(id);
            if (existing.getOwnerId() == null || !existing.getOwnerId().equals(sellerId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Not your branch"));
            }

            shopService.delete(id);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(Map.of("message", "Branch deleted")));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Failed to delete branch"));
        }
    }
}