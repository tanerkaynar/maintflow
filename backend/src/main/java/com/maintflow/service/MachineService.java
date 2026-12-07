package com.maintflow.service;

import com.maintflow.dto.CreateMachineRequest;
import com.maintflow.dto.MachineResponse;
import com.maintflow.dto.MachineStatsResponse;
import com.maintflow.entity.Machine;
import com.maintflow.entity.enums.MachineStatus;
import com.maintflow.exception.BusinessRuleException;
import com.maintflow.repository.MachineRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MachineService {

    private final MachineRepository machineRepository;

    @Transactional(readOnly = true)
    public List<MachineResponse> getAllMachines() {
        return machineRepository.findAll(Sort.by("code").ascending())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public MachineResponse createMachine(CreateMachineRequest request) {
        String normalizedCode = request.code().trim().toUpperCase();
        if (machineRepository.findByCode(normalizedCode).isPresent()) {
            throw new BusinessRuleException("Bu makine kodu zaten kayıtlı: " + normalizedCode);
        }

        Machine machine = Machine.builder()
                .code(normalizedCode)
                .name(request.name().trim())
                .department(request.department().trim())
                .status(MachineStatus.ACTIVE)
                .build();

        return toResponse(machineRepository.save(machine));
    }

    private MachineResponse toResponse(Machine m) {
        return new MachineResponse(
                m.getId(),
                m.getCode(),
                m.getName(),
                m.getDepartment(),
                m.getStatus(),
                m.getCreatedAt()
        );
    }


    @Transactional(readOnly = true)
    public List<MachineStatsResponse> getMachineMaintenanceStats() {
        return machineRepository.fetchMachineMaintenanceStatsRaw()
                .stream()
                .map(row -> new MachineStatsResponse(
                        ((Number) row[0]).longValue(),
                        (String) row[1],
                        (String) row[2],
                        (String) row[3],
                        (String) row[4],
                        ((Number) row[5]).longValue(),
                        ((Number) row[6]).longValue(),
                        ((Number) row[7]).longValue(),
                        ((Number) row[8]).longValue(),
                        row[9] != null ? ((Number) row[9]).doubleValue() : 0.0
                ))
                .toList();
    }

}
