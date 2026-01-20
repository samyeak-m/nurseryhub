package com.nursery.nurseryhub.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EncryptedPayload {
    // holds Base64 envelope produced by AesGcmCryptoService.encryptJson /
    // AesGcmEncryptionUtil.encrypt
    @JsonAlias({ "data", "ciphertext" })
    private String data;
}