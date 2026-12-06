package com.catalog.dto;

import java.util.UUID;

public record CompanyDto(
        UUID id,
        String name,
        String area
) {}