package com.profile.mapping;

import com.catalog.dto.*;
import com.catalog.entity.*;
import com.catalog.options.dto.CatalogOptionDto;
import com.catalog.options.enums.CurrencyCode;
import com.catalog.options.enums.SeniorityLevel;
import com.catalog.options.enums.WorkFormat;
import com.profile.dto.ProfileDto;
import com.profile.entity.ProfileEntity;
import com.profile.entity.ProfileSkillEntity;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ProfileMapper {
    public ProfileDto toDto(
            ProfileEntity profile,
            List<ProfileSkillEntity> profileSkills
    ) {

        return ProfileDto.builder()
                .nickname(profile.getNickname())

                .company(toCompanyDto(profile.getCompany()))
                .country(toCountryDto(profile.getCountry()))
                .city(toCityDto(profile.getCity()))
                .profession(toProfessionDto(profile.getProfession()))

                .workFormat(toOptionDto(profile.getWorkFormat()))
                .seniorityLevel(toOptionDto(profile.getSeniorityLevel()))
                .companyGrade(profile.getCompanyGrade())
                .workExperienceYears(profile.getWorkExperienceYears())
                .salary(profile.getSalary())
                .bonus(profile.getBonus())
                .currency(toOptionDto(profile.getCurrency()))

                .skills(profileSkills.stream()
                        .map(ps -> toSkillDto(ps.getSkill()))
                        .toList())

                .build();
    }

    private CompanyDto toCompanyDto(CompanyEntity company) {

        if (company == null) {
            return null;
        }

        return new CompanyDto(
                company.getId(),
                company.getName(),
                company.getArea()
        );
    }

    private CountryDto toCountryDto(CountryEntity country) {

        if (country == null) {
            return null;
        }

        return new CountryDto(
                country.getId(),
                country.getName(),
                country.getCode()
        );
    }

    private CityDto toCityDto(CityEntity city) {

        if (city == null) {
            return null;
        }

        return new CityDto(
                city.getId(),
                city.getName()
        );
    }

    private ProfessionDto toProfessionDto(ProfessionEntity profession) {

        if (profession == null) {
            return null;
        }

        return new ProfessionDto(
                profession.getId(),
                profession.getName(),
                profession.getCategory()
        );
    }

    private SkillDto toSkillDto(SkillEntity skill) {

        return new SkillDto(
                skill.getId(),
                skill.getName()
        );
    }

    private CatalogOptionDto toOptionDto(WorkFormat workFormat) {
        if (workFormat == null) {
            return null;
        }

        return new CatalogOptionDto(
                workFormat.name(),
                workFormat.getLabel()
        );
    }

    private CatalogOptionDto toOptionDto(SeniorityLevel seniorityLevel) {
        if (seniorityLevel == null) {
            return null;
        }

        return new CatalogOptionDto(
                seniorityLevel.name(),
                seniorityLevel.getLabel()
        );
    }

    private CatalogOptionDto toOptionDto(CurrencyCode currency) {
        if (currency == null) {
            return null;
        }

        return new CatalogOptionDto(
                currency.name(),
                currency.getLabel()
        );
    }
}