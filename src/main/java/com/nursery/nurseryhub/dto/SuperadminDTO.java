package com.nursery.nurseryhub.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class SuperadminDTO {
    private Long id;
    private String username;
    private String email;
    private String fullName;
    private String sessionToken;
    private LocalDateTime sessionExpiresAt;
}