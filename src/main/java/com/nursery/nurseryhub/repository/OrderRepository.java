package com.nursery.nurseryhub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.nursery.nurseryhub.entity.Order;
import com.nursery.nurseryhub.enums.OrderStatus;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByDisplayTrue();

    Optional<Order> findByIdAndDisplayTrue(Long id);

    Optional<Order> findByOrderNumberAndDisplayTrue(String orderNumber);

    @Query("SELECT o FROM Order o LEFT JOIN FETCH o.items oi LEFT JOIN FETCH oi.product WHERE o.buyer.id = :buyerId AND o.display = true ORDER BY o.createdAt DESC")
    List<Order> findByBuyerIdAndDisplayTrue(@Param("buyerId") Long buyerId);

    List<Order> findByStatusAndDisplayTrue(OrderStatus status);

    @Query("SELECT DISTINCT o FROM Order o LEFT JOIN FETCH o.items oi LEFT JOIN FETCH oi.product p LEFT JOIN FETCH p.shop WHERE o.display = true AND p.shop.id = :shopId ORDER BY o.createdAt DESC")
    List<Order> findByShopIdAndDisplayTrue(@Param("shopId") Long shopId);

    @Query("SELECT DISTINCT o FROM Order o LEFT JOIN FETCH o.items oi LEFT JOIN FETCH oi.product p LEFT JOIN FETCH p.shop WHERE o.display = true AND p.shop.owner.id = :sellerId ORDER BY o.createdAt DESC")
    List<Order> findBySellerIdAndDisplayTrue(@Param("sellerId") Long sellerId);
}