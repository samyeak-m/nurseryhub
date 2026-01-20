package com.nursery.nurseryhub.entity;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import com.nursery.nurseryhub.enums.OrderStatus;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "orders", indexes = {
        @Index(name = "idx_order_number", columnList = "orderNumber"),
        @Index(name = "idx_order_buyer", columnList = "buyer_id"),
        @Index(name = "idx_order_status", columnList = "status"),
        @Index(name = "idx_order_display", columnList = "display"),
        @Index(name = "idx_order_buyer_display", columnList = "buyer_id, display"),
        @Index(name = "idx_order_status_display", columnList = "status, display"),
        @Index(name = "idx_order_created", columnList = "createdAt DESC")
})
@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
@AllArgsConstructor
public class Order extends BaseEntity {

    @Column(nullable = false, unique = true, length = 50)
    private String orderNumber;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal;

    @Column(precision = 10, scale = 2, columnDefinition = "DECIMAL(10,2) DEFAULT 0.0")
    private BigDecimal shippingCost = BigDecimal.ZERO;

    @Column(precision = 10, scale = 2, columnDefinition = "DECIMAL(10,2) DEFAULT 0.0")
    private BigDecimal tax = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal total;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, columnDefinition = "VARCHAR(20) DEFAULT 'PENDING'")
    private OrderStatus status = OrderStatus.PENDING;

    @Column(length = 500)
    private String shippingAddress;

    @Column(length = 20)
    private String phone;

    @Column(length = 1000)
    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    @Column(length = 20, columnDefinition = "VARCHAR(20) DEFAULT 'OFFLINE'")
    private String paymentMethod = "OFFLINE"; 

    @Column(length = 20, columnDefinition = "VARCHAR(20) DEFAULT 'PENDING'")
    private String paymentStatus = "PENDING"; 

    @Column(length = 100)  
    private String paymentGatewayTxnId;
}