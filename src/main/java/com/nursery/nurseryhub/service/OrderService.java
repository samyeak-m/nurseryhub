package com.nursery.nurseryhub.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nursery.nurseryhub.dto.OrderDTO;
import com.nursery.nurseryhub.dto.OrderItemDTO;
import com.nursery.nurseryhub.entity.Order;
import com.nursery.nurseryhub.entity.OrderItem;
import com.nursery.nurseryhub.entity.Product;
import com.nursery.nurseryhub.entity.User;
import com.nursery.nurseryhub.enums.OrderStatus;
import com.nursery.nurseryhub.repository.OrderRepository;
import com.nursery.nurseryhub.repository.OrderItemRepository;
import com.nursery.nurseryhub.repository.ProductRepository;
import com.nursery.nurseryhub.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderService {
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public List<OrderDTO> findAll() {
        return orderRepository.findByDisplayTrue().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public OrderDTO findById(Long id) {
        Order order = orderRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        return convertToDTO(order);
    }

    public OrderDTO findByOrderNumber(String orderNumber) {
        Order order = orderRepository.findByOrderNumberAndDisplayTrue(orderNumber)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        return convertToDTO(order);
    }

    public List<OrderDTO> findByBuyerId(Long buyerId) {
        return orderRepository.findByBuyerIdAndDisplayTrue(buyerId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<OrderDTO> findByStatus(OrderStatus status) {
        return orderRepository.findByStatusAndDisplayTrue(status).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<OrderDTO> findByShopId(Long shopId) {
        return orderRepository.findByShopIdAndDisplayTrue(shopId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<OrderDTO> findOrderBySellerId(Long sellerId) {
        List<OrderItem> items = orderItemRepository.findBySellerIdWithOrder(sellerId);
        Map<Order, List<OrderItem>> grouped = items.stream().collect(Collectors.groupingBy(OrderItem::getOrder));
        List<OrderDTO> result = new ArrayList<>();
        for (Map.Entry<Order, List<OrderItem>> entry : grouped.entrySet()) {
            result.add(convertToDTOForSeller(entry.getKey(), entry.getValue()));
        }
        return result;
    }

    private OrderDTO convertToDTOForSeller(Order order, List<OrderItem> sellerItems) {
        OrderDTO dto = new OrderDTO();
        dto.setId(order.getId());
        dto.setOrderNumber(order.getOrderNumber());
        dto.setStatus(order.getStatus());
        dto.setShippingAddress(order.getShippingAddress());
        dto.setPhone(order.getPhone());
        dto.setNotes(order.getNotes());
        dto.setBuyerId(order.getBuyer().getId());
        dto.setBuyerName(order.getBuyer().getFullName());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setUpdatedAt(order.getUpdatedAt());

        BigDecimal subtotal = sellerItems.stream().map(OrderItem::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        dto.setSubtotal(subtotal);
        dto.setShippingCost(BigDecimal.ZERO);
        dto.setTax(BigDecimal.ZERO);
        dto.setTotal(subtotal);

        List<OrderItemDTO> itemDTOs = sellerItems.stream().map(this::convertItemToDTO).collect(Collectors.toList());
        dto.setItems(itemDTOs);

        return dto;
    }

    @Transactional
    public OrderDTO create(OrderDTO dto) {
        Order order = new Order();
        updateEntity(order, dto);
        order.setOrderNumber(generateOrderNumber());
        order = orderRepository.save(order);
        return convertToDTO(order);
    }

    @Transactional
    public OrderDTO update(Long id, OrderDTO dto) {
        Order order = orderRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        // Store old status before update
        OrderStatus oldStatus = order.getStatus();

        updateEntity(order, dto);
        order = orderRepository.save(order);

        // If status changed to RETURNED or CANCELLED, restore inventory
        if (oldStatus != OrderStatus.RETURNED && dto.getStatus() == OrderStatus.RETURNED) {
            restoreInventoryForReturn(id);
        } else if (oldStatus != OrderStatus.CANCELLED && dto.getStatus() == OrderStatus.CANCELLED) {
            restoreInventoryForCancellation(id);
        }

        return convertToDTO(order);
    }

    @Transactional
    public void delete(Long id) {
        Order order = orderRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        order.setDisplay(false);
        orderRepository.save(order);
    }

    private void updateEntity(Order entity, OrderDTO dto) {
        entity.setSubtotal(dto.getSubtotal());
        entity.setShippingCost(dto.getShippingCost());
        entity.setTax(dto.getTax());
        entity.setTotal(dto.getTotal());
        entity.setStatus(dto.getStatus());
        entity.setShippingAddress(dto.getShippingAddress());
        entity.setPhone(dto.getPhone());
        entity.setNotes(dto.getNotes());
        if (dto.getBuyerId() == null) {
            throw new RuntimeException("Buyer ID cannot be null");
        }
        entity.setBuyer(
                userRepository.findById(dto.getBuyerId()).orElseThrow(() -> new RuntimeException("Buyer not found")));
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : OrderStatus.PENDING);
        entity.setPaymentMethod(dto.getPaymentMethod() != null ? dto.getPaymentMethod() : "OFFLINE");
        entity.setPaymentStatus(dto.getPaymentStatus() != null ? dto.getPaymentStatus() : "PENDING");
        entity.setPaymentGatewayTxnId(dto.getPaymentGatewayTxnId());

        // Only set items if this is a CREATE operation (i.e., entity.getId() == null)
        if (entity.getId() == null && dto.getItems() != null && !dto.getItems().isEmpty()) {
            List<OrderItem> items = new ArrayList<>();
            for (OrderItemDTO itemDTO : dto.getItems()) {
                OrderItem item = new OrderItem();
                item.setQuantity(itemDTO.getQuantity());
                item.setPrice(itemDTO.getPrice());
                item.setSubtotal(itemDTO.getSubtotal());
                if (itemDTO.getProductId() != null) {
                    Product product = productRepository.findById(Objects.requireNonNull(itemDTO.getProductId()))
                            .orElse(null);
                    if (product != null) {
                        // Validate and deduct inventory
                        int currentStock = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
                        int orderedQuantity = itemDTO.getQuantity();

                        if (currentStock < orderedQuantity) {
                            throw new RuntimeException("Insufficient stock for product: " + product.getName() +
                                    ". Available: " + currentStock + ", Requested: " + orderedQuantity);
                        }

                        // Deduct stock
                        int newStock = currentStock - orderedQuantity;
                        product.setStockQuantity(newStock);
                        product.setInStock(newStock > 0);
                        productRepository.save(product);
                    }
                    item.setProduct(product);
                    item.setSeller(product != null ? product.getShop().getOwner() : null);
                } else {
                    item.setProduct(null);
                    item.setSeller(null);
                }
                item.setOrder(entity);
                items.add(item);
            }
            entity.setItems(items);
        }
    }

    private OrderDTO convertToDTO(Order entity) {
        OrderDTO dto = new OrderDTO();
        dto.setId(entity.getId());
        dto.setOrderNumber(entity.getOrderNumber());
        dto.setSubtotal(entity.getSubtotal());
        dto.setShippingCost(entity.getShippingCost());
        dto.setTax(entity.getTax());
        dto.setTotal(entity.getTotal());
        dto.setStatus(entity.getStatus());
        dto.setShippingAddress(entity.getShippingAddress());
        dto.setPhone(entity.getPhone());
        dto.setNotes(entity.getNotes());
        dto.setBuyerId(entity.getBuyer().getId());
        dto.setBuyerName(entity.getBuyer().getFullName());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        dto.setPaymentMethod(entity.getPaymentMethod());
        dto.setPaymentStatus(entity.getPaymentStatus());
        dto.setPaymentGatewayTxnId(entity.getPaymentGatewayTxnId()); // Add this: Map to DTO

        List<OrderItemDTO> items = entity.getItems().stream()
                .map(this::convertItemToDTO)
                .collect(Collectors.toList());
        dto.setItems(items);

        return dto;
    }

    private OrderItemDTO convertItemToDTO(OrderItem entity) {
        OrderItemDTO dto = new OrderItemDTO();
        dto.setId(entity.getId());
        dto.setQuantity(entity.getQuantity());
        dto.setPrice(entity.getPrice());
        dto.setSubtotal(entity.getSubtotal());
        dto.setProductId(entity.getProduct().getId());
        dto.setProductName(entity.getProduct().getName());
        return dto;
    }

    private String generateOrderNumber() {
        return "ORD" + System.currentTimeMillis();
    }

    public boolean isOrderItemOwnedBySeller(Long orderId, Long sellerId) {
        List<OrderItem> items = orderItemRepository.findByOrderIdAndDisplayTrue(orderId);
        return items.stream().anyMatch(item -> item.getSeller().getId().equals(sellerId));
    }

    /**
     * Restore inventory when order is returned and items received back by seller
     * 
     * @param orderId The order ID to restore inventory for
     */
    @Transactional
    public void restoreInventoryForReturn(Long orderId) {
        Order order = orderRepository.findByIdAndDisplayTrue(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        // Only restore if order status is RETURNED (received by seller)
        if (order.getStatus() != OrderStatus.RETURNED) {
            throw new RuntimeException("Can only restore inventory for returned orders");
        }

        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            if (product != null) {
                int currentStock = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
                int returnedQuantity = item.getQuantity();

                // Add stock back
                int newStock = currentStock + returnedQuantity;
                product.setStockQuantity(newStock);
                product.setInStock(true); // Product is back in stock
                productRepository.save(product);
            }
        }
    }

    /**
     * Restore inventory when order is cancelled
     * 
     * @param orderId The order ID to restore inventory for
     */
    @Transactional
    public void restoreInventoryForCancellation(Long orderId) {
        Order order = orderRepository.findByIdAndDisplayTrue(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            if (product != null) {
                int currentStock = product.getStockQuantity() != null ? product.getStockQuantity() : 0;
                int cancelledQuantity = item.getQuantity();

                // Add stock back
                int newStock = currentStock + cancelledQuantity;
                product.setStockQuantity(newStock);
                product.setInStock(true); // Product is back in stock
                productRepository.save(product);
            }
        }
    }

    @Transactional
    public void updatePaymentStatus(String orderNumber, String paymentStatus, String paymentGatewayTxnId) {
        Order order = orderRepository.findByOrderNumberAndDisplayTrue(orderNumber)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        order.setPaymentStatus(paymentStatus);
        if (paymentGatewayTxnId != null) {
            order.setPaymentGatewayTxnId(paymentGatewayTxnId);
        }

        // Optionally, update order status based on payment
        if ("COMPLETED".equals(paymentStatus)) {
            order.setStatus(OrderStatus.CONFIRMED);
        } else if ("FAILED".equals(paymentStatus)) {
            order.setStatus(OrderStatus.CANCELLED); // Or handle as needed
        }

        orderRepository.save(order);
    }
}