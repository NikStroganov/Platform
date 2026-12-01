package com.catalog.dto;

import java.util.UUID;

public record ProfessionDto(
        UUID id,
        String name,
        String category
) {}