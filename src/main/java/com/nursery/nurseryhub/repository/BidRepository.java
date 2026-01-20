package com.nursery.nurseryhub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.nursery.nurseryhub.entity.Bid;

@Repository
public interface BidRepository extends JpaRepository<Bid, Long> {
    List<Bid> findByDisplayTrue();
    Optional<Bid> findByIdAndDisplayTrue(Long id);
    List<Bid> findByAuctionIdAndDisplayTrueOrderByAmountDesc(Long auctionId);
    List<Bid> findByBidderIdAndDisplayTrue(Long bidderId);
}