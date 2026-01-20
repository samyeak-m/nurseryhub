package com.nursery.nurseryhub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.nursery.nurseryhub.entity.Shop;
import com.nursery.nurseryhub.enums.BusinessModel;

@Repository
public interface ShopRepository extends JpaRepository<Shop, Long> {
    List<Shop> findByDisplayTrue();
    Optional<Shop> findByIdAndDisplayTrue(Long id);
    List<Shop> findByOwnerIdAndDisplayTrue(Long ownerId);
    List<Shop> findByBusinessModelAndDisplayTrue(BusinessModel businessModel);
}