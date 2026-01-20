package com.nursery.nurseryhub.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nursery.nurseryhub.dto.AuctionDTO;
import com.nursery.nurseryhub.entity.Auction;
import com.nursery.nurseryhub.entity.Shop;
import com.nursery.nurseryhub.enums.AuctionStatus;
import com.nursery.nurseryhub.repository.AuctionRepository;
import com.nursery.nurseryhub.repository.ShopRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuctionService {
    
    private final AuctionRepository auctionRepository;
    private final ShopRepository shopRepository;
    
    public List<AuctionDTO> findAll() {
        return auctionRepository.findByDisplayTrue().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    public AuctionDTO findById(Long id) {
        Auction auction = auctionRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Auction not found"));
        return convertToDTO(auction);
    }
    
    public List<AuctionDTO> findByStatus(AuctionStatus status) {
        return auctionRepository.findByStatusAndDisplayTrue(status).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    public List<AuctionDTO> findByShopId(Long shopId) {
        return auctionRepository.findByShopIdAndDisplayTrue(shopId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    @Transactional
    public AuctionDTO create(AuctionDTO dto) {
        Auction auction = new Auction();
        updateEntity(auction, dto);
        auction = auctionRepository.save(auction);
        return convertToDTO(auction);
    }
    
    @Transactional
    public AuctionDTO update(Long id, AuctionDTO dto) {
        Auction auction = auctionRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Auction not found"));
        updateEntity(auction, dto);
        auction = auctionRepository.save(auction);
        return convertToDTO(auction);
    }
    
    @Transactional
    public void delete(Long id) {
        Auction auction = auctionRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Auction not found"));
        auction.setDisplay(false);
        auctionRepository.save(auction);
    }
    
    private void updateEntity(Auction entity, AuctionDTO dto) {
        entity.setTitle(dto.getTitle());
        entity.setDescription(dto.getDescription());
        entity.setStartingBid(dto.getStartingBid());
        entity.setCurrentBid(dto.getCurrentBid());
        entity.setMinIncrement(dto.getMinIncrement());
        entity.setStartDate(dto.getStartDate());
        entity.setEndDate(dto.getEndDate());
        entity.setStatus(dto.getStatus());
        entity.setImages(dto.getImages());
        entity.setCategory(dto.getCategory());
        
        if (dto.getShopId() != null) {
            Shop shop = shopRepository.findById(dto.getShopId())
                    .orElseThrow(() -> new RuntimeException("Shop not found"));
            entity.setShop(shop);
        }
    }
    
    private AuctionDTO convertToDTO(Auction entity) {
        AuctionDTO dto = new AuctionDTO();
        dto.setId(entity.getId());
        dto.setTitle(entity.getTitle());
        dto.setDescription(entity.getDescription());
        dto.setStartingBid(entity.getStartingBid());
        dto.setCurrentBid(entity.getCurrentBid());
        dto.setMinIncrement(entity.getMinIncrement());
        dto.setStartDate(entity.getStartDate());
        dto.setEndDate(entity.getEndDate());
        dto.setStatus(entity.getStatus());
        dto.setImages(entity.getImages());
        dto.setCategory(entity.getCategory());
        dto.setBidCount(entity.getBidCount());
        dto.setShopId(entity.getShop().getId());
        dto.setShopName(entity.getShop().getName());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}