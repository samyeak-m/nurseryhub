package com.nursery.nurseryhub.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.nursery.nurseryhub.enums.OrderStatus;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderDTO {
    private Long id;
    private String orderNumber;
    private BigDecimal subtotal;
    private BigDecimal shippingCost;
    private BigDecimal tax;
    private BigDecimal total;
    private OrderStatus status;
    private String shippingAddress;
    private String phone;
    private String notes;
    private Long buyerId;
    private String buyerName;
    private List<OrderItemDTO> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String paymentMethod;
    private String paymentStatus;
    private String paymentGatewayTxnId;
}