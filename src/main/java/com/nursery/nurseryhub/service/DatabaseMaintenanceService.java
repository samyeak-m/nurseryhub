package com.nursery.nurseryhub.service;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class DatabaseMaintenanceService {
    
    private final JdbcTemplate jdbcTemplate;
    
    /**
     * Optimize all tables daily at 2 AM
     */
    @Scheduled(cron = "0 0 2 * * ?")
    @Transactional
    public void optimizeTables() {
        log.info("Starting database optimization...");
        
        List<String> tables = List.of(
            "users", "shops", "categories", "products", 
            "auctions", "bids", "orders", "order_items"
        );
        
        for (String table : tables) {
            try {
                jdbcTemplate.execute("OPTIMIZE TABLE " + table);
                log.info("Optimized table: {}", table);
            } catch (Exception e) {
                log.error("Error optimizing table {}: {}", table, e.getMessage());
            }
        }
        
        log.info("Database optimization completed");
    }
    
    /**
     * Analyze tables weekly on Sunday at 3 AM
     */
    @Scheduled(cron = "0 0 3 ? * SUN")
    @Transactional
    public void analyzeTables() {
        log.info("Starting table analysis...");
        
        List<String> tables = List.of(
            "users", "shops", "categories", "products", 
            "auctions", "bids", "orders", "order_items"
        );
        
        for (String table : tables) {
            try {
                jdbcTemplate.execute("ANALYZE TABLE " + table);
                log.info("Analyzed table: {}", table);
            } catch (Exception e) {
                log.error("Error analyzing table {}: {}", table, e.getMessage());
            }
        }
        
        log.info("Table analysis completed");
    }
    
    /**
     * Clean up old soft-deleted records older than 90 days
     */
    @Scheduled(cron = "0 0 4 1 * ?") // First day of each month at 4 AM
    @Transactional
    public void cleanupOldDeletedRecords() {
        log.info("Starting cleanup of old deleted records...");
        
        try {
            // Clean up old bids
            int bidsDeleted = jdbcTemplate.update(
                "DELETE FROM bids WHERE display = false AND updated_at < DATE_SUB(NOW(), INTERVAL 90 DAY)"
            );
            log.info("Deleted {} old bid records", bidsDeleted);
            
            // Clean up old order items
            int orderItemsDeleted = jdbcTemplate.update(
                "DELETE FROM order_items WHERE display = false AND updated_at < DATE_SUB(NOW(), INTERVAL 90 DAY)"
            );
            log.info("Deleted {} old order item records", orderItemsDeleted);
            
            log.info("Cleanup completed successfully");
        } catch (Exception e) {
            log.error("Error during cleanup: {}", e.getMessage());
        }
    }
}