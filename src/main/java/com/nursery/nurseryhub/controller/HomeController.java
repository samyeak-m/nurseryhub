package com.nursery.nurseryhub.controller;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.nursery.nurseryhub.dto.UserDTO;
import com.nursery.nurseryhub.enums.UserRole;
import com.nursery.nurseryhub.service.UserService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

@Controller
public class HomeController {

    private final UserService userService;

    public HomeController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/")
    public String home() {
        return "desktop/index";
    }

    @GetMapping("/information")
    public String information() {
        return "desktop/layout/information";
    }

    @GetMapping("/about")
    public String about() {
        return "desktop/layout/about";
    }

    @GetMapping("/terms")
    public String terms() {
        return "desktop/layout/terms";
    }

    @GetMapping("/privacy")
    public String privacy() {
        return "desktop/layout/privacy";
    }

    @GetMapping("/products")
    public String products() {
        return "desktop/product/products";
    }

    @GetMapping("/product")
    public String product() {
        return "desktop/product/product";
    }

    @GetMapping("/contact")
    public String contact() {
        return "desktop/layout/contact";
    }

    @GetMapping("/auction-list")
    public String auctionList() {
        return "desktop/auction/auction-list";
    }

    @GetMapping("/auction-seller")
    public String auctionSeller() {
        return "desktop/auction/auction-seller";
    }

    @GetMapping("/cart")
    public String cart() {

        return "desktop/shop/cart";
    }

    @GetMapping("/checkout")
    public String checkout() {
        return "desktop/shop/payment";
    }

    @GetMapping("/payment")
    public String payment() {
        return "desktop/shop/payment";
    }

    @GetMapping("/shop")
    public String shop() {
        return "desktop/shop/shop";
    }

    @GetMapping("/shop-detail")
    public String shopDetail() {
        return "desktop/shop/shop-detail";
    }

    @GetMapping("/login")
    public String login(HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId != null) {
            UserDTO user = userService.findById(userId);
            if (user != null && user.getRole() == UserRole.SELLER) {
                return "seller-dashboard";
            } else {
                return "desktop/index";
            }
        }
        return "desktop/log/login";
    }

    @GetMapping("/register")
    public String register() {
        return "desktop/log/register";
    }

    @GetMapping("/superlogin")
    public String superlogin() {
        return "desktop/superadmin/superlogin";
    }

    @GetMapping("/superdashboard")
    public String superdashboard() {
        return "desktop/superadmin/superdashboard";
    }

    @GetMapping("/superdashboard/users")
    public String superdashboardUsers() {
        return "desktop/superadmin/users";
    }

    @GetMapping("/superdashboard/products")
    public String superdashboardProducts() {
        return "desktop/superadmin/products";
    }

    @GetMapping("/superdashboard/reports")
    public String superdashboardReports() {
        return "desktop/superadmin/reports";
    }

    @GetMapping("/set-password")
    public String showSetPasswordPage(@RequestParam String token, Model model) {
        model.addAttribute("token", token);
        return "desktop/superadmin/set-password";
    }

    @GetMapping("/forgot-password")
    public String forgotPassword() {
        return "desktop/log/forgot-password";
    }

    @GetMapping("/seller-dashboard")
    public String sellerDashboard() {
        return "desktop/seller-dashboard";
    }

    @GetMapping("/buyer/order-history")
    public String buyerOrderHistory() {
        return "desktop/buyer/order-history";
    }

    @GetMapping("/my-orders")
    public String myOrders() {
        return "desktop/buyer/order-history";
    }

    @GetMapping("/uploads/**")
    public ResponseEntity<Resource> serveUploads(HttpServletRequest request) {
        String path = request.getRequestURI().substring("/uploads/".length());
        Path basePath = Paths.get("target/classes/static/uploads");
        Path filePath = basePath.resolve(path).normalize();

        if (!filePath.startsWith(basePath)) {
            return ResponseEntity.badRequest().build();
        }

        Resource resource = new FileSystemResource(filePath);
        if (resource.exists() && resource.isReadable()) {
            String contentType = "application/octet-stream";
            try {
                contentType = Files.probeContentType(filePath);
            } catch (Exception e) {
            }
            if (contentType == null) {
                contentType = "application/octet-stream";
            }
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(resource);
        }
        return ResponseEntity.notFound().build();
    }

}
