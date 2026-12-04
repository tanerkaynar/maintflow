package com.maintflow.dto;

import com.maintflow.entity.enums.MachineStatus;
import com.maintflow.entity.enums.Priority;
import com.maintflow.entity.enums.WorkOrderStatus;
import java.time.LocalDateTime;

public record WorkOrderResponse(
        Long id,
        Long machineId,
        String machineCode,
        String machineName,
        MachineStatus machineStatus,
        Long reportedById,
        String reportedByName,
        Long assignedToId,
        String assignedToName,
        String title,
        String description,
        Priority priority,
        WorkOrderStatus status,
        String resolutionNote,
        LocalDateTime createdAt,
        LocalDateTime closedAt
) {}
