package com.profile.dto;

import com.catalog.dto.*;
import com.catalog.options.dto.CatalogOptionDto;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;

import java.math.BigDecimal;
import java.util.List;

@Builder
@Schema(description = "DTO для профиля пользователя")
public record ProfileDto(


    String nickname,

    CompanyDto company,
    CountryDto country,
    CityDto city,
    ProfessionDto profession,

    CatalogOptionDto workFormat,
    CatalogOptionDto seniorityLevel,
    String companyGrade,
    BigDecimal workExperienceYears,
    BigDecimal salary,
    BigDecimal bonus,
    CatalogOptionDto currency,
    List<SkillDto> skills
) {}