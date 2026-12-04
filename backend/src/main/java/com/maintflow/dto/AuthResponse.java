package com.maintflow.dto;

public record AuthResponse(
        String token,
        UserInfoResponse user
) {}
