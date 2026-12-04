package com.maintflow.dto;

import com.maintflow.entity.enums.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateWorkOrderRequest(
        @NotNull(message = "Makine seçimi zorunludur")
        Long machineId,

        @NotBlank(message = "Arıza başlığı zorunludur")
        String title,

        @NotBlank(message = "Arıza açıklaması zorunludur")
        String description,

        @NotNull(message = "Öncelik seviyesi zorunludur")
        Priority priority
) {}
