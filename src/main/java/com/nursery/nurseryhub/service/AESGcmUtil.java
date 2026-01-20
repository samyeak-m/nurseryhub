package com.nursery.nurseryhub.service;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.security.SecureRandom;

public final class AESGcmUtil {
    private AESGcmUtil() {
    }

    public static final int IV_LEN = 12; // 96 bits
    public static final int TAG_BITS = 128;
    private static final SecureRandom SR = new SecureRandom();

    public static byte[] generateIv() {
        byte[] iv = new byte[IV_LEN];
        SR.nextBytes(iv);
        return iv;
    }

    // returns ciphertext || tag
    public static byte[] encrypt(byte[] plaintext, SecretKeySpec aesKey, byte[] iv) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        GCMParameterSpec spec = new GCMParameterSpec(TAG_BITS, iv);
        cipher.init(Cipher.ENCRYPT_MODE, aesKey, spec);
        return cipher.doFinal(plaintext);
    }

    // input is ciphertext || tag
    public static byte[] decrypt(byte[] ciphertextWithTag, SecretKeySpec aesKey, byte[] iv) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        GCMParameterSpec spec = new GCMParameterSpec(TAG_BITS, iv);
        cipher.init(Cipher.DECRYPT_MODE, aesKey, spec);
        return cipher.doFinal(ciphertextWithTag);
    }
}