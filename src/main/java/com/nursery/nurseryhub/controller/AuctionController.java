package com.nursery.nurseryhub.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nursery.nurseryhub.dto.AuctionDTO;
import com.nursery.nurseryhub.enums.AuctionStatus;
import com.nursery.nurseryhub.service.AuctionService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auctions")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuctionController {
    
    private final AuctionService auctionService;
    
    @GetMapping
    public ResponseEntity<List<AuctionDTO>> getAllAuctions() {
        return ResponseEntity.ok(auctionService.findAll());
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<AuctionDTO> getAuctionById(@PathVariable Long id) {
        return ResponseEntity.ok(auctionService.findById(id));
    }
    
    @GetMapping("/status/{status}")
    public ResponseEntity<List<AuctionDTO>> getAuctionsByStatus(@PathVariable AuctionStatus status) {
        return ResponseEntity.ok(auctionService.findByStatus(status));
    }
    
    @GetMapping("/shop/{shopId}")
    public ResponseEntity<List<AuctionDTO>> getAuctionsByShopId(@PathVariable Long shopId) {
        return ResponseEntity.ok(auctionService.findByShopId(shopId));
    }
    
    @PostMapping
    public ResponseEntity<AuctionDTO> createAuction(@RequestBody AuctionDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(auctionService.create(dto));
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<AuctionDTO> updateAuction(@PathVariable Long id, @RequestBody AuctionDTO dto) {
        return ResponseEntity.ok(auctionService.update(id, dto));
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAuction(@PathVariable Long id) {
        auctionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}