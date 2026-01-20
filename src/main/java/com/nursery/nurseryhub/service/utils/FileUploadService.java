package com.nursery.nurseryhub.service.utils;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileUploadService {

    private static final String UPLOAD_DIR = "target/classes/static/uploads";

    public String uploadImage(MultipartFile file, String subDir) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new IllegalArgumentException("Only image files are allowed");
        }

        // normalize and sanitize subDir segments, allowing nested dirs like
        // "shops/qrcodes"
        String safeSubDir = (subDir == null) ? "" : subDir.trim();
        Path baseDir = Paths.get(System.getProperty("user.dir")).resolve(UPLOAD_DIR).toAbsolutePath().normalize();
        Path uploadPath = baseDir;
        String webSubPath = "";

        if (!safeSubDir.isEmpty()) {
            String[] segments = safeSubDir.split("[/\\\\]");
            StringBuilder webBuilder = new StringBuilder();
            for (String seg : segments) {
                String safeSeg = seg.replaceAll("[^a-zA-Z0-9_\\-]", "_");
                uploadPath = uploadPath.resolve(safeSeg);
                if (webBuilder.length() > 0)
                    webBuilder.append('/');
                webBuilder.append(safeSeg);
            }
            webSubPath = webBuilder.toString();
        }

        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        // Generate safe filename
        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null) {
            int idx = originalFilename.lastIndexOf('.');
            if (idx >= 0) {
                extension = originalFilename.substring(idx);
            }
        }
        String filename = UUID.randomUUID().toString() + extension;

        Path filePath = uploadPath.resolve(filename).normalize();
        if (!filePath.startsWith(baseDir)) {
            throw new SecurityException("Invalid file path");
        }

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, filePath, StandardCopyOption.REPLACE_EXISTING);
        }

        // Return web-accessible path (leading slash). Use forward slashes for URLs.
        return "/uploads" + (webSubPath.isEmpty() ? "" : "/" + webSubPath) + "/" + filename;
    }
}
