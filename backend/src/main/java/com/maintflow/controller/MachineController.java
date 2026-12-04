package com.maintflow.controller;

import com.maintflow.dto.CreateMachineRequest;
import com.maintflow.dto.MachineResponse;
import com.maintflow.service.MachineService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/machines")
@RequiredArgsConstructor
public class MachineController {

    private final MachineService machineService;

    @GetMapping
    public ResponseEntity<List<MachineResponse>> getAll() {
        return ResponseEntity.ok(machineService.getAllMachines());
    }

    @PostMapping
    @PreAuthorize("hasRole('MANAGER')")
    public ResponseEntity<MachineResponse> create(@Valid @RequestBody CreateMachineRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(machineService.createMachine(request));
    }
}
