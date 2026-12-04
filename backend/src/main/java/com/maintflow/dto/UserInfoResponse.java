package com.maintflow.dto;

import com.maintflow.entity.enums.Role;

public record UserInfoResponse(
        Long id,
        String fullName,
        String email,
        Role role
) {}
