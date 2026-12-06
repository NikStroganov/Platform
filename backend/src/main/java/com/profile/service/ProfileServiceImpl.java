package com.profile.service;

import com.auth.user.entity.UserEntity;
import com.auth.user.repo.UserRepo;
import com.profile.dao.ProfileRepo;
import com.profile.dao.ProfileSkillRepo;
import com.profile.dto.ProfileDto;
import com.profile.entity.ProfileEntity;
import com.profile.entity.ProfileSkillEntity;
import com.profile.mapping.ProfileMapper;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/*
    @Service - помечаем класс как сервисный компонент, Spring автоматически зарегистрирует его как Bean

    @RequiredArgsConstructor - генерирует конструктор со всеми final полями (или с полями с аннотацией @NonNull)
    Помогает внедрять зависимости через конструктор — лучший способ DI в Spring

    Optional - обертка над объектом. Явно показываем, что результат может отсутствовать, и страхуемся от NPE
 */

@Service
@RequiredArgsConstructor
public class ProfileServiceImpl implements ProfileService {

    private final UserRepo userRepo;
    private final ProfileRepo profileRepo;
    private final ProfileSkillRepo profileSkillRepo;
    private final ProfileMapper profileMapper;

    @Override
    @Transactional(readOnly = true)
    public ProfileDto getProfile(String email) {

        UserEntity user = userRepo.findByEmail(email)
                .orElseThrow(() ->
                        new EntityNotFoundException("User not found"));

        ProfileEntity profile = profileRepo.findByUserId(user.getId())
                .orElseThrow(() ->
                        new EntityNotFoundException("Profile not found"));

        List<ProfileSkillEntity> profileSkills =
                profileSkillRepo.findAllByUserId(user.getId());

        return profileMapper.toDto(profile, profileSkills);
    }

    /*
    DONE
     Непроизводительный поиск по всей БД - добавить поиск по email
     Правильнее сделать поиск по email через базу, чтобы проверка выполнялась на уровне SQL, а не на уровне Java
     */
}