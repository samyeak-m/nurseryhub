package com.nursery.nurseryhub.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BidDTO {
    private Long id;
    private BigDecimal amount;
    private Long auctionId;
    private String auctionTitle;
    private Long bidderId;
    private String bidderName;
    private LocalDateTime createdAt;
}