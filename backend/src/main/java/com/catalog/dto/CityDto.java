package com.catalog.dto;

import java.util.UUID;

public record CityDto(
        UUID id,
        String name
) {}