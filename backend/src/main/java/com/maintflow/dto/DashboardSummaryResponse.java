package com.maintflow.dto;

public record DashboardSummaryResponse(
        long totalMachines,
        long downMachines,
        long openWorkOrders,
        long pendingApprovalWorkOrders
) {}
