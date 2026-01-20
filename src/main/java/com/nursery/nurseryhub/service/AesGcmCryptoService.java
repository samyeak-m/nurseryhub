package com.nursery.nurseryhub.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Service
public class AesGcmCryptoService {

    private final String cryptoPassword;

    public AesGcmCryptoService(@Value("${crypto.password}") String cryptoPassword) {
        this.cryptoPassword = cryptoPassword;
    }

    // Encrypt raw JSON string
    public String encryptJson(String json) {
        if (json == null)
            throw new IllegalArgumentException("json required");
        try {
            // plaintext is already JSON text
            return AesGcmEncryptionUtil.encrypt(json, cryptoPassword);
        } catch (Exception e) {
            throw new RuntimeException("Encryption failed", e);
        }
    }

    // Decrypt to raw JSON string
    public String decryptToJson(String base64Ciphertext) {
        if (base64Ciphertext == null)
            throw new IllegalArgumentException("ciphertext required");
        try {
            return AesGcmEncryptionUtil.decrypt(base64Ciphertext, cryptoPassword);
        } catch (IllegalArgumentException ie) {
            throw ie;
        } catch (Exception e) {
            throw new RuntimeException("Decryption failed", e);
        }
    }
}