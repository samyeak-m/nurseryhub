package com.nursery.nurseryhub.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductDTO {
    private Long id;
    private String name;
    private String description;
    private BigDecimal price;
    private BigDecimal originalPrice;
    private Integer stockQuantity;
    private String unit;
    private String image;
    private List<String> images;
    private Double rating;
    private Integer reviewCount;
    private Boolean featured;
    private Boolean inStock;
    private Long categoryId;
    private String categoryName;
    private Long shopId;
    private String shopName;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}