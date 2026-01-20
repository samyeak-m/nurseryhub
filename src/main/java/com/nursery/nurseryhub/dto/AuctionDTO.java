package com.nursery.nurseryhub.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.nursery.nurseryhub.enums.AuctionStatus;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AuctionDTO {
    private Long id;
    private String title;
    private String description;
    private BigDecimal startingBid;
    private BigDecimal currentBid;
    private BigDecimal minIncrement;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private AuctionStatus status;
    private List<String> images;
    private String category;
    private Integer bidCount;
    private Long shopId;
    private String shopName;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}