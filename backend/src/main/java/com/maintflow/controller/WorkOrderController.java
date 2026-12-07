package com.maintflow.controller;

import com.maintflow.dto.*;
import com.maintflow.entity.enums.Priority;
import com.maintflow.entity.enums.WorkOrderStatus;
import com.maintflow.service.WorkOrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/work-orders")
@RequiredArgsConstructor
public class WorkOrderController {

    private final WorkOrderService workOrderService;

    @GetMapping
    public ResponseEntity<PageResponse<WorkOrderResponse>> list(
            @RequestParam(required = false) WorkOrderStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(workOrderService.getWorkOrdersPaged(status, priority, search, page, size));
    }


    @GetMapping("/{id}")
    public ResponseEntity<WorkOrderResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(workOrderService.getWorkOrderById(id));
    }

    @GetMapping("/{id}/logs")
    public ResponseEntity<List<WorkOrderLogResponse>> getLogs(@PathVariable Long id) {
        return ResponseEntity.ok(workOrderService.getWorkOrderLogs(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('OPERATOR', 'MANAGER')")
    public ResponseEntity<WorkOrderResponse> create(
            @Valid @RequestBody CreateWorkOrderRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workOrderService.createWorkOrder(request, authentication.getName()));
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<WorkOrderResponse> assign(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(workOrderService.assignWorkOrder(id, authentication.getName()));
    }

    @PatchMapping("/{id}/submit-approval")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<WorkOrderResponse> submitForApproval(
            @PathVariable Long id,
            @Valid @RequestBody SubmitApprovalRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(workOrderService.submitForApproval(id, request, authentication.getName()));
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<WorkOrderResponse> approve(
            @PathVariable Long id,
            @RequestBody(required = false) DecisionNoteRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(workOrderService.approveWorkOrder(id, request, authentication.getName()));
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<WorkOrderResponse> reject(
            @PathVariable Long id,
            @RequestBody DecisionNoteRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(workOrderService.rejectWorkOrder(id, request, authentication.getName()));
    }
}
