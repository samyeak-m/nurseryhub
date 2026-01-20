package com.nursery.nurseryhub.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nursery.nurseryhub.dto.BidDTO;
import com.nursery.nurseryhub.entity.Auction;
import com.nursery.nurseryhub.entity.Bid;
import com.nursery.nurseryhub.entity.User;
import com.nursery.nurseryhub.repository.AuctionRepository;
import com.nursery.nurseryhub.repository.BidRepository;
import com.nursery.nurseryhub.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BidService {
    
    private final BidRepository bidRepository;
    private final AuctionRepository auctionRepository;
    private final UserRepository userRepository;
    
    public List<BidDTO> findAll() {
        return bidRepository.findByDisplayTrue().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    public BidDTO findById(Long id) {
        Bid bid = bidRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Bid not found"));
        return convertToDTO(bid);
    }
    
    public List<BidDTO> findByAuctionId(Long auctionId) {
        return bidRepository.findByAuctionIdAndDisplayTrueOrderByAmountDesc(auctionId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    public List<BidDTO> findByBidderId(Long bidderId) {
        return bidRepository.findByBidderIdAndDisplayTrue(bidderId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    @Transactional
    public BidDTO create(BidDTO dto) {
        Bid bid = new Bid();
        updateEntity(bid, dto);
        bid = bidRepository.save(bid);
        
        // Update auction's current bid and bid count
        Auction auction = bid.getAuction();
        auction.setCurrentBid(bid.getAmount());
        auction.setBidCount(auction.getBidCount() + 1);
        auctionRepository.save(auction);
        
        return convertToDTO(bid);
    }
    
    @Transactional
    public void delete(Long id) {
        Bid bid = bidRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Bid not found"));
        bid.setDisplay(false);
        bidRepository.save(bid);
    }
    
    private void updateEntity(Bid entity, BidDTO dto) {
        entity.setAmount(dto.getAmount());
        
        if (dto.getAuctionId() != null) {
            Auction auction = auctionRepository.findById(dto.getAuctionId())
                    .orElseThrow(() -> new RuntimeException("Auction not found"));
            entity.setAuction(auction);
        }
        
        if (dto.getBidderId() != null) {
            User bidder = userRepository.findById(dto.getBidderId())
                    .orElseThrow(() -> new RuntimeException("Bidder not found"));
            entity.setBidder(bidder);
        }
    }
    
    private BidDTO convertToDTO(Bid entity) {
        BidDTO dto = new BidDTO();
        dto.setId(entity.getId());
        dto.setAmount(entity.getAmount());
        dto.setAuctionId(entity.getAuction().getId());
        dto.setAuctionTitle(entity.getAuction().getTitle());
        dto.setBidderId(entity.getBidder().getId());
        dto.setBidderName(entity.getBidder().getFullName());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}