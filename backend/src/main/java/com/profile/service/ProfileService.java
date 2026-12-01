package com.profile.service;

import com.profile.dto.ProfileDto;

public interface ProfileService {
    ProfileDto getProfile(String email);
}