package com.profile.dao;

import com.profile.entity.ProfileEntity;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

//Параметры JpaRepository - сущность, с которой работаем и класс первичного ключа

@Repository
public interface ProfileRepo extends JpaRepository<ProfileEntity, UUID> {
    boolean existsByNicknameIgnoreCase(String nickname);

    @EntityGraph(attributePaths = {
            "company",
            "country",
            "city",
            "profession"
    })
    Optional<ProfileEntity> findByUserId(UUID userId);
}