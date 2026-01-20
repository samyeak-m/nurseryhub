package com.nursery.nurseryhub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.nursery.nurseryhub.entity.Auction;
import com.nursery.nurseryhub.enums.AuctionStatus;

@Repository
public interface AuctionRepository extends JpaRepository<Auction, Long> {
    List<Auction> findByDisplayTrue();
    Optional<Auction> findByIdAndDisplayTrue(Long id);
    List<Auction> findByStatusAndDisplayTrue(AuctionStatus status);
    List<Auction> findByShopIdAndDisplayTrue(Long shopId);
}