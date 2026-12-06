package com.catalog.dto;

import java.util.UUID;

public record CountryDto(
        UUID id,
        String name,
        String code
) {}