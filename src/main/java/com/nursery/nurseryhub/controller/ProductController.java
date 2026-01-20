package com.nursery.nurseryhub.controller;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.nursery.nurseryhub.dto.EncryptedPayload;
import com.nursery.nurseryhub.dto.ProductDTO;
import com.nursery.nurseryhub.enums.UserRole;
import com.nursery.nurseryhub.service.ProductService;
import com.nursery.nurseryhub.service.utils.EncryptionUtils;
import com.nursery.nurseryhub.service.utils.FileUploadService;
import com.nursery.nurseryhub.service.ShopService;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ProductController {

    private final ProductService productService;
    private final EncryptionUtils encryptionUtils;
    private final FileUploadService fileUploadService;
    private final ShopService shopService;

    private Long requireSeller(HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        Object roleObj = session.getAttribute("userRole");

        if (userId == null) {
            throw new IllegalArgumentException("not logged in");
        }

        // Accept stored String (role name) or enum instance
        String roleName = null;
        if (roleObj instanceof UserRole ur) {
            roleName = ur.name();
        } else if (roleObj != null) {
            roleName = roleObj.toString();
        }

        if (!UserRole.SELLER.name().equals(roleName)) {
            throw new IllegalArgumentException("not seller");
        }
        return userId;
    }

    @GetMapping
    public ResponseEntity<?> getAllProducts(
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Long shopId,
            @RequestParam(required = false) Long categoryId) {
        List<ProductDTO> products;
        if (featured != null && featured) {
            products = productService.findFeatured();
        } else if (shopId != null) {
            products = productService.findByShopId(shopId);
        } else if (categoryId != null) {
            products = productService.findByCategoryId(categoryId);
        } else {
            products = productService.findAll();
        }
        if (limit != null && products.size() > limit) {
            products = products.subList(0, limit);
        }
        return ResponseEntity.ok(encryptionUtils.encryptResponse(products));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getProductById(@PathVariable Long id) {
        ProductDTO product = productService.findById(id);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(product));
    }

    @GetMapping("/category/{categoryId}")
    public ResponseEntity<?> getProductsByCategoryId(@PathVariable Long categoryId) {
        List<ProductDTO> products = productService.findByCategoryId(categoryId);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(products));
    }

    @GetMapping("/shop/{shopId}")
    public ResponseEntity<?> getProductsByShopId(@PathVariable Long shopId) {
        List<ProductDTO> products = productService.findByShopId(shopId);
        return ResponseEntity.ok(encryptionUtils.encryptResponse(products));
    }

    @GetMapping("/featured")
    public ResponseEntity<?> getFeaturedProducts() {
        List<ProductDTO> products = productService.findFeatured();
        return ResponseEntity.ok(encryptionUtils.encryptResponse(products));
    }

    /**
     * Encrypted "products" API for the logged-in seller.
     */
    @GetMapping("/my")
    public ResponseEntity<?> myProducts(HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            List<ProductDTO> products = productService.findAll().stream()
                    .filter(p -> shopService.findById(p.getShopId()).getOwnerId().equals(sellerId))
                    .toList();
            return ResponseEntity.ok(encryptionUtils.encryptResponse(products));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Failed to load products"));
        }
    }

    @PostMapping(value = "/my", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createMyProduct(@RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "images", required = false) MultipartFile[] images, HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            ProductDTO dto = encryptionUtils.decryptRequest(encryptedPayload, ProductDTO.class);
            if (!shopService.findById(dto.getShopId()).getOwnerId().equals(sellerId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "not your shop"));
            }
            if (images != null && images.length > 0) {
                List<String> imagePaths = new ArrayList<>();
                for (MultipartFile img : images) {
                    if (!img.isEmpty()) {
                        String path = fileUploadService.uploadImage(img, "products");
                        imagePaths.add(path);
                    }
                }
                dto.setImages(imagePaths);
                if (!imagePaths.isEmpty()) {
                    dto.setImage(imagePaths.get(0)); // Set primary image
                }
            }
            ProductDTO created = productService.create(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(encryptionUtils.encryptResponse(created));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid payload"));
        }
    }

    @PutMapping(value = "/my/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> updateMyProduct(
            @PathVariable Long id,
            @RequestPart("payload") EncryptedPayload encryptedPayload,
            @RequestPart(value = "images", required = false) MultipartFile[] images,
            HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            ProductDTO existing = productService.findById(id);
            if (!shopService.findById(existing.getShopId()).getOwnerId().equals(sellerId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "not your product"));
            }
            ProductDTO dto = encryptionUtils.decryptRequest(encryptedPayload, ProductDTO.class);
            dto.setId(id); // 🔥 MUST set ID for update
            if (!shopService.findById(dto.getShopId()).getOwnerId().equals(sellerId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "not your shop"));
            }
            List<String> allImages = dto.getImages() != null ? new ArrayList<>(dto.getImages()) : new ArrayList<>();
            if (images != null && images.length > 0) {
                for (MultipartFile img : images) {
                    if (!img.isEmpty()) {
                        String path = fileUploadService.uploadImage(img, "products");
                        allImages.add(path);
                    }
                }
            }
            dto.setImages(allImages);
            if (!allImages.isEmpty()) {
                dto.setImage(allImages.get(0)); // Set primary image
            }
            ProductDTO updated = productService.update(id, dto);
            return ResponseEntity.ok(encryptionUtils.encryptResponse(updated));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid payload"));
        }
    }

    @DeleteMapping("/my/{id}")
    public ResponseEntity<?> deleteMyProduct(@PathVariable Long id, HttpSession session) {
        try {
            Long sellerId = requireSeller(session);
            ProductDTO existing = productService.findById(id);
            if (!shopService.findById(existing.getShopId()).getOwnerId().equals(sellerId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Not your product"));
            }
            productService.delete(id);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Failed to delete product"));
        }
    }
}