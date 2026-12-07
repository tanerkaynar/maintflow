package com.maintflow.controller;

import com.maintflow.dto.DashboardSummaryResponse;
import com.maintflow.dto.MachineStatsResponse;
import com.maintflow.service.MachineService;
import com.maintflow.service.WorkOrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final WorkOrderService workOrderService;
    private final MachineService machineService;

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummaryResponse> getSummary() {
        return ResponseEntity.ok(workOrderService.getDashboardSummary());
    }

    @GetMapping("/machine-stats")
    public ResponseEntity<List<MachineStatsResponse>> getMachineStats() {
        return ResponseEntity.ok(machineService.getMachineMaintenanceStats());
    }
}
