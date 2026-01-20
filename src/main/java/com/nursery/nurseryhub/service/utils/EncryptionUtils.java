package com.nursery.nurseryhub.service.utils;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nursery.nurseryhub.dto.EncryptedPayload;
import com.nursery.nurseryhub.service.AesGcmCryptoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EncryptionUtils {

    private final AesGcmCryptoService aesGcmCryptoService;
    private final ObjectMapper objectMapper;

    public EncryptedPayload encryptResponse(Object dto) {
        try {
            String json = objectMapper.writeValueAsString(dto);
            String encrypted = aesGcmCryptoService.encryptJson(json);
            EncryptedPayload payload = new EncryptedPayload();
            payload.setData(encrypted);
            return payload;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Serialization failed", e);
        }
    }

    public <T> T decryptRequest(EncryptedPayload payload, Class<T> clazz) {
        if (payload == null || payload.getData() == null) {
            throw new IllegalArgumentException("ciphertext required");
        }
        try {
            String json = aesGcmCryptoService.decryptToJson(payload.getData());
            return objectMapper.readValue(json, clazz);
        } catch (IllegalArgumentException ie) {
            throw ie;
        } catch (Exception e) {
            throw new RuntimeException("Decryption or parsing failed", e);
        }
    }
}
