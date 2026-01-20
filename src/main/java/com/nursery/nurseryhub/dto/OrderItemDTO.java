package com.nursery.nurseryhub.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderItemDTO {
    private Long id;
    private Integer quantity;
    private BigDecimal price;
    private BigDecimal subtotal;
    private Long productId;
    private String productName;
    private String productImage;
}