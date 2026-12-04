package com.maintflow.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateMachineRequest(
        @NotBlank(message = "Makine kodu zorunludur")
        String code,

        @NotBlank(message = "Makine adı zorunludur")
        String name,

        @NotBlank(message = "Bölüm adı zorunludur")
        String department
) {}
