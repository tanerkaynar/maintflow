package com.maintflow.dto;

public record MachineStatsResponse(
        Long machineId,
        String machineCode,
        String machineName,
        String department,
        String machineStatus,
        long totalOrders,
        long openOrders,
        long criticalOrders,
        long closedOrders,
        double avgResolutionHours
) {}