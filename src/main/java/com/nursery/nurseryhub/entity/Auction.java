package com.nursery.nurseryhub.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.nursery.nurseryhub.enums.AuctionStatus;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "auctions", indexes = {
    @Index(name = "idx_auction_status", columnList = "status"),
    @Index(name = "idx_auction_shop", columnList = "shop_id"),
    @Index(name = "idx_auction_display", columnList = "display"),
    @Index(name = "idx_auction_end_date", columnList = "endDate"),
    @Index(name = "idx_auction_start_date", columnList = "startDate"),
    @Index(name = "idx_auction_status_display", columnList = "status, display"),
    @Index(name = "idx_auction_shop_display", columnList = "shop_id, display"),
    @Index(name = "idx_auction_status_end", columnList = "status, endDate")
})
@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
@AllArgsConstructor
public class Auction extends BaseEntity {
    
    @Column(nullable = false, length = 200)
    private String title;
    
    @Column(length = 2000)
    private String description;
    
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal startingBid;
    
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal currentBid;
    
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal minIncrement;
    
    @Column(nullable = false)
    private LocalDateTime startDate;
    
    @Column(nullable = false)
    private LocalDateTime endDate;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, columnDefinition = "VARCHAR(20) DEFAULT 'PENDING'")
    private AuctionStatus status = AuctionStatus.PENDING;
    
    @ElementCollection
    @CollectionTable(name = "auction_images", joinColumns = @JoinColumn(name = "auction_id"))
    @Column(name = "image_url", length = 500)
    private List<String> images = new ArrayList<>();
    
    @Column(length = 100)
    private String category;
    
    @Column(columnDefinition = "INT DEFAULT 0")
    private Integer bidCount = 0;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shop_id", nullable = false)
    private Shop shop;
    
    @OneToMany(mappedBy = "auction", cascade = CascadeType.ALL)
    private List<Bid> bids = new ArrayList<>();
}