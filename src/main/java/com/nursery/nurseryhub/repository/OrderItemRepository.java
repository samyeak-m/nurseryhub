package com.nursery.nurseryhub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.nursery.nurseryhub.entity.OrderItem;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    List<OrderItem> findByDisplayTrue();

    Optional<OrderItem> findByIdAndDisplayTrue(Long id);

    List<OrderItem> findByOrderIdAndDisplayTrue(Long orderId);

    @Query("SELECT oi FROM OrderItem oi JOIN FETCH oi.order o WHERE oi.seller.id = :sellerId AND oi.display = true ORDER BY o.createdAt DESC")
    List<OrderItem> findBySellerIdWithOrder(@Param("sellerId") Long sellerId);
}