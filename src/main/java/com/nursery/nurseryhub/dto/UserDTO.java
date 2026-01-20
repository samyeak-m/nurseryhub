package com.nursery.nurseryhub.dto;

import java.time.LocalDateTime;

import com.nursery.nurseryhub.enums.UserRole;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserDTO {
    private Long id;
    private String email;
    private String fullName;
    private String phone;
    private String address;
    private UserRole role;
    private String avatar;
    private Boolean verified;
    private Boolean display;
    private String password;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String status; // Or UserStatus enum
    private String verificationToken;
    private LocalDateTime tokenExpiry;

    private String passwordSetupToken;

    private LocalDateTime passwordSetupExpiry;

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPasswordSetupToken() {
        return passwordSetupToken;
    }

    public void setPasswordSetupToken(String passwordSetupToken) {
        this.passwordSetupToken = passwordSetupToken;
    }

    public LocalDateTime getPasswordSetupExpiry() {
        return passwordSetupExpiry;
    }

    public void setPasswordSetupExpiry(LocalDateTime passwordSetupExpiry) {
        this.passwordSetupExpiry = passwordSetupExpiry;
    }
}