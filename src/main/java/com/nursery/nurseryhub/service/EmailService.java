package com.nursery.nurseryhub.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String baseUrl;

    public EmailService(JavaMailSender mailSender, @Value("${app.base-url}") String baseUrl) {
        this.mailSender = mailSender;
        this.baseUrl = baseUrl;
    }

    public void sendVerificationEmail(String toEmail, String token, String fullName) {
        String subject = "Email Verification Required - AgroHub";
        String verificationUrl = baseUrl + "/api/users/verify?token=" + token;
        String body = "Dear " + fullName + ",\n\n" +
                "Thank you for registering with AgroHub, your trusted platform for agricultural marketplace solutions.\n\n"
                +
                "To complete your registration and activate your account, please verify your email address by clicking the link below:\n\n"
                +
                verificationUrl + "\n\n" +
                "This verification link will expire in 24 hours for security reasons. If you did not request this registration, please ignore this email.\n\n"
                +
                "If you encounter any issues or need assistance, feel free to contact our support team.\n\n" +
                "Best regards,\n" +
                "The AgroHub Team\n" +
                "support@agrohub.com\n" +
                "www.agrohub.com";

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("samyak@mandalasystem.com.np");
        message.setTo(toEmail);
        message.setSubject(subject);
        message.setText(body);

        mailSender.send(message);
    }

    public void sendPasswordSetupEmail(String toEmail, String token, String fullName) {
        String subject = "Set Your Password - NurseryHub";
        String setupUrl = baseUrl + "/set-password?token=" + token; // Adjust URL as needed
        String body = "Dear " + fullName + ",\n\n" +
                "Your account has been created on NurseryHub. To set your password and start using the platform, please click the link below:\n\n"
                +
                setupUrl + "\n\n" +
                "This link will expire in 24 hours. If you did not expect this email, please contact support.\n\n" +
                "Best regards,\n" +
                "The AgroHub Team\n" +
                "support@agrohub.com\n" +
                "www.agrohub.com";

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("samyak@mandalasystem.com.np");
        message.setTo(toEmail);
        message.setSubject(subject);
        message.setText(body);

        mailSender.send(message);
    }

    public void sendPasswordResetEmail(String toEmail, String token, String fullName) {
        String subject = "Reset Your Password - NurseryHub";
        String resetUrl = baseUrl + "/set-password?token=" + token;
        String body = "Dear " + fullName + ",\n\n" +
                "You have requested to reset your password for NurseryHub.\n\n" +
                "To reset your password, please click the link below:\n\n" +
                resetUrl + "\n\n" +
                "This link will expire in 24 hours. If you did not request this, please ignore this email.\n\n" +
                "Best regards,\n" +
                "The AgroHub Team\n" +
                "support@agrohub.com\n" +
                "www.agrohub.com";

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("samyak@mandalasystem.com.np");
        message.setTo(toEmail);
        message.setSubject(subject);
        message.setText(body);

        mailSender.send(message);
    }
}
