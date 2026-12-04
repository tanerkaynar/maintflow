package com.maintflow.dto;

import com.maintflow.entity.enums.WorkOrderStatus;
import java.time.LocalDateTime;

public record WorkOrderLogResponse(
        Long id,
        String changedByName,
        String changedByRole,
        WorkOrderStatus fromStatus,
        WorkOrderStatus toStatus,
        String note,
        LocalDateTime createdAt
) {}
