package com.nursery.nurseryhub.controller;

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
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import lombok.RequiredArgsConstructor;
import com.nursery.nurseryhub.dto.CategoryDTO;
import com.nursery.nurseryhub.dto.EncryptedPayload;
import com.nursery.nurseryhub.enums.UserRole;
import com.nursery.nurseryhub.service.CategoryService;
import com.nursery.nurseryhub.service.utils.FileUploadService;
import com.nursery.nurseryhub.service.utils.EncryptionUtils;
import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;
    private final EncryptionUtils encryptionUtils;
    private final FileUploadService fileUploadService;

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

    @GetMapping
    public ResponseEntity<EncryptedPayload> getAllCategories() {
        List<CategoryDTO> categories = categoryService.findAll();
        return ResponseEntity.ok(encryptionUtils.encryptResponse(categories));
    }

    /**
     * Encrypted "categories" API for the logged-in seller.
     */
    @GetMapping("/my")
    public ResponseEntity<?> myCategories(HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            List<CategoryDTO> categories = categoryService.findAll().stream()
                    .filter(c -> c.getParentId() != null && c.getParentId().equals(sellerId))
                    .toList();
            return ResponseEntity.ok(encryptionUtils.encryptResponse(categories));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Failed to load categories"));
        }
    }

    @PostMapping(value = "/my", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createMyCategory(@RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "image", required = false) MultipartFile image, HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            CategoryDTO dto = encryptionUtils.decryptRequest(encryptedPayload, CategoryDTO.class);
            dto.setParentId(sellerId);
            if (image != null && !image.isEmpty()) {
                String imagePath = fileUploadService.uploadImage(image, "categories");
                dto.setImage(imagePath);
            }
            CategoryDTO created = categoryService.create(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(encryptionUtils.encryptResponse(created));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.badRequest().body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(encryptionUtils.encryptResponse(Map.of("error", "Invalid payload")));
        }
    }

    @PutMapping(value = "/my/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> updateMyCategory(@PathVariable Long id,
            @RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "image", required = false) MultipartFile image, HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            CategoryDTO existing = categoryService.findById(id);
            if (existing.getParentId() == null || !existing.getParentId().equals(sellerId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Not your category"));
            }
            CategoryDTO dto = encryptionUtils.decryptRequest(encryptedPayload, CategoryDTO.class);
            dto.setParentId(sellerId);
            if (image != null && !image.isEmpty()) {
                String imagePath = fileUploadService.uploadImage(image, "categories");
                dto.setImage(imagePath);
            }
            CategoryDTO updated = categoryService.update(id, dto);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(updated));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid payload"));
        }
    }

    @DeleteMapping("/my/{id}")
    public ResponseEntity<?> deleteMyCategory(@PathVariable Long id, HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            CategoryDTO existing = categoryService.findById(id);
            if (existing.getParentId() == null || !existing.getParentId().equals(sellerId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Not your category"));
            }
            categoryService.delete(id);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(Map.of("message", "Category deleted")));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Failed to delete category"));
        }
    }
}