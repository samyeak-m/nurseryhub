package com.nursery.nurseryhub.dto;

import java.time.LocalDateTime;

import com.nursery.nurseryhub.enums.BusinessModel;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ShopDTO {
    private Long id;
    private String name;
    private String description;
    private String image;
    private String phone;
    private String email;
    private String address;
    private Double latitude;
    private Double longitude;
    private Double rating;
    private Integer reviewCount;
    private BusinessModel businessModel;
    private Long ownerId;
    private String ownerName;
    private Integer productCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String qrcode;
}