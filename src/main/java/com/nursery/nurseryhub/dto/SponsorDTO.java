package com.nursery.nurseryhub.dto;

import lombok.Data;

@Data
public class SponsorDTO {
    private Long id;
    private String name;
    private String type;
    private String logo;
    private String description;
    private String website;
}
