 package com.maintflow.service;

import com.maintflow.dto.CreateMachineRequest;
import com.maintflow.dto.MachineResponse;
import com.maintflow.entity.Machine;
import com.maintflow.entity.enums.MachineStatus;
import com.maintflow.exception.BusinessRuleException;
import com.maintflow.repository.MachineRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MachineServiceTest {

    @Mock
    private MachineRepository machineRepository;

    @InjectMocks
    private MachineService machineService;

    @Test
    @DisplayName("14. Yeni makine kodu büyük harfe çevrilip ACTIVE olarak kaydedilir")
    void createMachine_WhenCodeUnique_NormalizesAndSavesActive() {
        CreateMachineRequest request = new CreateMachineRequest(" cnc-09 ", "Yeni CNC", "Talaşlı İmalat");

        when(machineRepository.findByCode("CNC-09")).thenReturn(Optional.empty());
        when(machineRepository.save(any(Machine.class))).thenAnswer(inv -> {
            Machine m = inv.getArgument(0);
            m.setId(50L);
            return m;
        });

        MachineResponse response = machineService.createMachine(request);

        assertEquals("CNC-09", response.code());
        assertEquals(MachineStatus.ACTIVE, response.status());
        verify(machineRepository).save(any(Machine.class));
    }

    @Test
    @DisplayName("15. Aynı kodla ikinci makine eklenmeye çalışılırsa BusinessRuleException fırlatılır")
    void createMachine_WhenDuplicateCode_ThrowsException() {
        CreateMachineRequest request = new CreateMachineRequest("cnc-01", "Kopya Makine", "PresHane");
        when(machineRepository.findByCode("CNC-01")).thenReturn(Optional.of(Machine.builder().code("CNC-01").build()));

        assertThrows(BusinessRuleException.class, () -> machineService.createMachine(request));
        verify(machineRepository, never()).save(any());
    }
}
