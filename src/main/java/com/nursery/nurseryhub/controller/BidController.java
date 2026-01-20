package com.nursery.nurseryhub.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nursery.nurseryhub.dto.BidDTO;
import com.nursery.nurseryhub.service.BidService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bids")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class BidController {
    
    private final BidService bidService;
    
    @GetMapping
    public ResponseEntity<List<BidDTO>> getAllBids() {
        return ResponseEntity.ok(bidService.findAll());
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<BidDTO> getBidById(@PathVariable Long id) {
        return ResponseEntity.ok(bidService.findById(id));
    }
    
    @GetMapping("/auction/{auctionId}")
    public ResponseEntity<List<BidDTO>> getBidsByAuctionId(@PathVariable Long auctionId) {
        return ResponseEntity.ok(bidService.findByAuctionId(auctionId));
    }
    
    @GetMapping("/bidder/{bidderId}")
    public ResponseEntity<List<BidDTO>> getBidsByBidderId(@PathVariable Long bidderId) {
        return ResponseEntity.ok(bidService.findByBidderId(bidderId));
    }
    
    @PostMapping
    public ResponseEntity<BidDTO> createBid(@RequestBody BidDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bidService.create(dto));
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBid(@PathVariable Long id) {
        bidService.delete(id);
        return ResponseEntity.noContent().build();
    }
}