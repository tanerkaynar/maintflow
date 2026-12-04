package com.maintflow.dto;

import jakarta.validation.constraints.NotBlank;

public record SubmitApprovalRequest(
        @NotBlank(message = "Onaya göndermek için çözüm notu zorunludur")
        String resolutionNote
) {}
