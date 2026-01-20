package com.nursery.nurseryhub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.nursery.nurseryhub.entity.Product;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByDisplayTrue();
    Optional<Product> findByIdAndDisplayTrue(Long id);
    List<Product> findByCategoryIdAndDisplayTrue(Long categoryId);
    List<Product> findByShopIdAndDisplayTrue(Long shopId);
    List<Product> findByFeaturedTrueAndDisplayTrue();
}