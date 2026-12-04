package com.maintflow.dto;

import com.maintflow.entity.enums.MachineStatus;
import java.time.LocalDateTime;

public record MachineResponse(
        Long id,
        String code,
        String name,
        String department,
        MachineStatus status,
        LocalDateTime createdAt
) {}
