package com.profile.dao;

import com.profile.entity.ProfileSkillEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;
@Repository
public interface ProfileSkillRepo extends JpaRepository<ProfileSkillEntity, UUID> {

    @Query("""
            SELECT ps
            FROM ProfileSkillEntity ps
            JOIN FETCH ps.skill
            WHERE ps.profile.userId = :userId
            ORDER BY ps.skill.name
            """)
    List<ProfileSkillEntity> findAllByUserId(
            @Param("userId") UUID userId
    );
}