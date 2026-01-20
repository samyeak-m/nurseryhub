package com.nursery.nurseryhub.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "sponsor")
@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
@AllArgsConstructor
public class Sponsor extends BaseEntity {
    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String type; // e.g., "gold", "silver", "bronze"

    private String logo; // URL or path to logo image

    private String description;

    private String website;
}
