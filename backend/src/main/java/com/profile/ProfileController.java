package com.profile;

import com.profile.dto.ProfileDto;
import com.profile.service.ProfileService;
import com.utils.responsevalidator.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

/*
    @RequestBody — Spring автоматически маппит JSON из запроса в DTO
    @GetMapping("/{id}") + @PathVariable значит, что id должен идти в URL, а не в теле запроса
 */

@RestController
@RequiredArgsConstructor
@RequestMapping("api/v1/userProfile")
public class ProfileController {
    private final ProfileService profileService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<ProfileDto>> getProfile(
            @AuthenticationPrincipal Jwt jwt
    ) {
        String email = jwt.getSubject();

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Profile received successfully",
                        profileService.getProfile(email)
                )
        );
    }
}