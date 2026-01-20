package com.nursery.nurseryhub.controller;

import com.nursery.nurseryhub.service.AesGcmCryptoService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/secure")
public class SecurePayloadController {

    private final AesGcmCryptoService crypto;

    public SecurePayloadController(AesGcmCryptoService crypto) {
        this.crypto = crypto;
    }

    // Accepts raw JSON body and returns ciphertext envelope
    @PostMapping(value = "/encrypt", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> encrypt(@RequestBody String payloadJson) {
        String ciphertext = crypto.encryptJson(payloadJson);
        return ResponseEntity.ok(Map.of("ciphertext", ciphertext));
    }

    // Accepts { "ciphertext":"..." } and returns decrypted JSON (raw)
    @PostMapping("/decrypt")
    public ResponseEntity<?> decrypt(@RequestBody Map<String, String> body) {
        String cipher = body.get("ciphertext");
        if (cipher == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "ciphertext required"));
        }
        try {
            String json = crypto.decryptToJson(cipher);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .body(json);
        } catch (IllegalArgumentException e) {
            String msg = e.getMessage() == null ? "" : e.getMessage().toLowerCase();
            if (msg.contains("invalid key") || msg.contains("tampered")
                    || msg.contains("unsupported ciphertext format")) {
                return ResponseEntity.status(401).body(Map.of("error", "authentication failed"));
            }
            return ResponseEntity.badRequest().body(Map.of("error", "invalid payload"));
        }
    }
}