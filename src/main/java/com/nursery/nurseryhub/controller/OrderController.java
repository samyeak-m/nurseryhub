package com.nursery.nurseryhub.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nursery.nurseryhub.dto.OrderDTO;
import com.nursery.nurseryhub.enums.OrderStatus;
import com.nursery.nurseryhub.service.OrderService;

import jakarta.servlet.http.HttpSession;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    public ResponseEntity<List<OrderDTO>> getAllOrders(HttpSession session) {
        Long superadminId = (Long) session.getAttribute("superadminId");
        if (superadminId == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(orderService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDTO> getOrderById(@PathVariable Long id, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        Long superadminId = (Long) session.getAttribute("superadminId");
        if (userId == null && superadminId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        OrderDTO order = orderService.findById(id);
        if (superadminId != null || order.getBuyerId().equals(userId)) {
            return ResponseEntity.ok(order);
        }
        // For seller, check if the order is for their products
        // For simplicity, assume if not buyer, forbidden; sellers should use list
        // endpoints
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    @GetMapping("/order-number/{orderNumber}")
    public ResponseEntity<OrderDTO> getOrderByOrderNumber(@PathVariable String orderNumber, HttpSession session) {
        Long superadminId = (Long) session.getAttribute("superadminId");
        if (superadminId == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(orderService.findByOrderNumber(orderNumber));
    }

    @GetMapping("/buyer/{buyerId}")
    public ResponseEntity<List<OrderDTO>> getOrdersByBuyerId(@PathVariable Long buyerId, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        Long superadminId = (Long) session.getAttribute("superadminId");
        if (userId == null && superadminId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (superadminId != null || userId.equals(buyerId)) {
            return ResponseEntity.ok(orderService.findByBuyerId(buyerId));
        } else {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<OrderDTO>> getOrdersByStatus(@PathVariable OrderStatus status, HttpSession session) {
        Long superadminId = (Long) session.getAttribute("superadminId");
        if (superadminId == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(orderService.findByStatus(status));
    }

    @GetMapping("/shop/{shopId}")
    public ResponseEntity<List<OrderDTO>> getOrdersByShopId(@PathVariable Long shopId, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        Long superadminId = (Long) session.getAttribute("superadminId");
        if (userId == null && superadminId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        // Check if user owns the shop or is superadmin
        // For simplicity, allow if superadmin or assume permission
        if (superadminId != null) {
            return ResponseEntity.ok(orderService.findByShopId(shopId));
        }
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    @GetMapping("/seller/{sellerId}")
    public ResponseEntity<List<OrderDTO>> getOrdersBySellerId(@PathVariable Long sellerId, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        // Only allow the seller themselves to access this endpoint
        if (userId == null || !userId.equals(sellerId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(orderService.findOrderBySellerId(sellerId));
    }

    @PostMapping
    public ResponseEntity<OrderDTO> createOrder(@RequestBody OrderDTO dto, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        // Assume buyer is the logged in user
        dto.setBuyerId(userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.create(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<OrderDTO> updateOrder(@PathVariable Long id, @RequestBody OrderDTO dto, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        // Check if user is the seller for any items in this order using seller_id
        OrderDTO order = orderService.findById(id);
        boolean isSeller = order.getItems().stream().anyMatch(item -> item.getProductId() != null
                && orderService.isOrderItemOwnedBySeller(id, userId));
        if (!isSeller) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        // Only allow status update, not other fields
        order.setStatus(dto.getStatus());
        OrderDTO updated = orderService.update(id, order);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrder(@PathVariable Long id, HttpSession session) {
        Long superadminId = (Long) session.getAttribute("superadminId");
        if (superadminId == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        orderService.delete(id);
        return ResponseEntity.noContent().build();
    }
}