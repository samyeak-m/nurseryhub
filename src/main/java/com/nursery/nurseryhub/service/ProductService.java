package com.nursery.nurseryhub.service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nursery.nurseryhub.dto.ProductDTO;
import com.nursery.nurseryhub.entity.Category;
import com.nursery.nurseryhub.entity.Product;
import com.nursery.nurseryhub.entity.Shop;
import com.nursery.nurseryhub.repository.CategoryRepository;
import com.nursery.nurseryhub.repository.ProductRepository;
import com.nursery.nurseryhub.repository.ShopRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ShopRepository shopRepository;

    public List<ProductDTO> findAll() {
        return productRepository.findByDisplayTrue().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public ProductDTO findById(Long id) {
        Product product = productRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        return convertToDTO(product);
    }

    public List<ProductDTO> findByCategoryId(Long categoryId) {
        return productRepository.findByCategoryIdAndDisplayTrue(categoryId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<ProductDTO> findByShopId(Long shopId) {
        return productRepository.findByShopIdAndDisplayTrue(shopId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<ProductDTO> findFeatured() {
        return productRepository.findByFeaturedTrueAndDisplayTrue().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public ProductDTO create(ProductDTO dto) {
        Product product = new Product();
        updateEntity(product, dto);
        product = productRepository.save(product);
        return convertToDTO(product);
    }

    @Transactional
    public ProductDTO update(Long id, ProductDTO dto) {
        Product product = productRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        updateEntity(product, dto);
        product = productRepository.save(product);
        return convertToDTO(product);
    }

    @Transactional
    public void delete(Long id) {
        Product product = productRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));
        product.setDisplay(false);
        productRepository.save(product);
    }

    private void updateEntity(Product entity, ProductDTO dto) {
        entity.setName(dto.getName());
        entity.setDescription(dto.getDescription());
        entity.setPrice(dto.getPrice());
        entity.setOriginalPrice(dto.getOriginalPrice());
        entity.setStockQuantity(dto.getStockQuantity());
        entity.setUnit(dto.getUnit());

        if (dto.getImages() != null && !dto.getImages().isEmpty()) {
            entity.setImage(String.join(",", dto.getImages()));
        } else if (dto.getImage() != null && !dto.getImage().isBlank()) {
            entity.setImage(dto.getImage());
        }

        entity.setFeatured(dto.getFeatured());
        entity.setInStock(dto.getInStock());

        Long categoryId = dto.getCategoryId();
        if (categoryId != null) {
            Category category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new RuntimeException("Category not found"));
            entity.setCategory(category);
        }

        if (dto.getShopId() != null) {
            Shop shop = shopRepository.findById(Objects.requireNonNull(dto.getShopId()))
                    .orElseThrow(() -> new RuntimeException("Shop not found"));
            entity.setShop(shop);
        }
    }

    private ProductDTO convertToDTO(Product entity) {
        ProductDTO dto = new ProductDTO();
        dto.setId(entity.getId());
        dto.setName(entity.getName());
        dto.setDescription(entity.getDescription());
        dto.setPrice(entity.getPrice());
        dto.setOriginalPrice(entity.getOriginalPrice());
        dto.setStockQuantity(entity.getStockQuantity());
        dto.setUnit(entity.getUnit());
        dto.setImage(entity.getImage());
        if (entity.getImage() != null && !entity.getImage().isBlank()) {
            dto.setImages(Arrays.asList(entity.getImage().split(",")));
        } else {
            dto.setImages(new ArrayList<>());
        }
        dto.setRating(entity.getRating());
        dto.setReviewCount(entity.getReviewCount());
        dto.setFeatured(entity.getFeatured());
        dto.setInStock(entity.getInStock());
        dto.setCategoryId(entity.getCategory().getId());
        dto.setCategoryName(entity.getCategory().getName());
        dto.setShopId(entity.getShop().getId());
        dto.setShopName(entity.getShop().getName());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}