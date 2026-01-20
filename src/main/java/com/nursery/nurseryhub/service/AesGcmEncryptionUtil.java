package com.nursery.nurseryhub.service;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import javax.crypto.BadPaddingException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;

public class AesGcmEncryptionUtil {

    private static final byte[] MAGIC = new byte[] { 'A', 'E', 'G', '1' };
    private static final int SALT_LEN = 16;
    private static final int PBKDF2_ITER = 100_000;
    private static final int KEY_LEN_BITS = 256;
    private static final SecureRandom SR = new SecureRandom();

    // Output: MAGIC | SALT | IV | CIPHERTEXT+TAG (Base64 encoded)
    public static String encrypt(String data, String password) {
        if (data == null || data.isEmpty())
            throw new IllegalArgumentException("Data required");
        if (password == null || password.length() < 8)
            throw new IllegalArgumentException("Password too short");

        try {
            byte[] plaintext = data.getBytes(StandardCharsets.UTF_8);
            byte[] salt = new byte[SALT_LEN];
            SR.nextBytes(salt);
            byte[] iv = AESGcmUtil.generateIv();
            SecretKeySpec key = deriveKey(password, salt);

            byte[] cipher = AESGcmUtil.encrypt(plaintext, key, iv);

            byte[] out = new byte[MAGIC.length + SALT_LEN + AESGcmUtil.IV_LEN + cipher.length];
            int p = 0;
            System.arraycopy(MAGIC, 0, out, p, MAGIC.length);
            p += MAGIC.length;
            System.arraycopy(salt, 0, out, p, SALT_LEN);
            p += SALT_LEN;
            System.arraycopy(iv, 0, out, p, AESGcmUtil.IV_LEN);
            p += AESGcmUtil.IV_LEN;
            System.arraycopy(cipher, 0, out, p, cipher.length);

            Arrays.fill(plaintext, (byte) 0);
            return Base64.getEncoder().encodeToString(out);
        } catch (Exception e) {
            throw new RuntimeException("Encryption failed", e);
        }
    }

    // Decrypt expects Base64 envelope produced by encrypt(...)
    public static String decrypt(String base64Envelope, String password) {
        if (base64Envelope == null || base64Envelope.trim().isEmpty())
            throw new IllegalArgumentException("Ciphertext required");
        if (password == null || password.length() < 8)
            throw new IllegalArgumentException("Password too short");

        try {
            byte[] all = Base64.getDecoder().decode(base64Envelope.trim());
            if (!(all.length >= MAGIC.length + SALT_LEN + AESGcmUtil.IV_LEN &&
                    Arrays.equals(Arrays.copyOfRange(all, 0, MAGIC.length), MAGIC))) {
                throw new IllegalArgumentException("Unsupported ciphertext format");
            }

            byte[] salt = Arrays.copyOfRange(all, MAGIC.length, MAGIC.length + SALT_LEN);
            byte[] iv = Arrays.copyOfRange(all, MAGIC.length + SALT_LEN, MAGIC.length + SALT_LEN + AESGcmUtil.IV_LEN);
            byte[] ct = Arrays.copyOfRange(all, MAGIC.length + SALT_LEN + AESGcmUtil.IV_LEN, all.length);

            SecretKeySpec key = deriveKey(password, salt);
            byte[] plain = AESGcmUtil.decrypt(ct, key, iv);

            Arrays.fill(ct, (byte) 0);
            Arrays.fill(salt, (byte) 0);
            return new String(plain, StandardCharsets.UTF_8);
        } catch (BadPaddingException e) {
            throw new IllegalArgumentException("Invalid key or tampered ciphertext");
        } catch (IllegalArgumentException iae) {
            throw iae;
        } catch (Exception e) {
            throw new RuntimeException("Decryption failed", e);
        }
    }

    private static SecretKeySpec deriveKey(String password, byte[] salt) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, PBKDF2_ITER, KEY_LEN_BITS);
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            byte[] keyBytes = skf.generateSecret(spec).getEncoded();
            SecretKeySpec ks = new SecretKeySpec(keyBytes, "AES");
            Arrays.fill(keyBytes, (byte) 0);
            return ks;
        } finally {
            spec.clearPassword();
        }
    }
}