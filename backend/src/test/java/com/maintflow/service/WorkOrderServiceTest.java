package com.maintflow.service;

import com.maintflow.dto.*;
import com.maintflow.entity.Machine;
import com.maintflow.entity.User;
import com.maintflow.entity.WorkOrder;
import com.maintflow.entity.WorkOrderLog;
import com.maintflow.entity.enums.MachineStatus;
import com.maintflow.entity.enums.Priority;
import com.maintflow.entity.enums.Role;
import com.maintflow.entity.enums.WorkOrderStatus;
import com.maintflow.exception.BusinessRuleException;
import com.maintflow.repository.MachineRepository;
import com.maintflow.repository.UserRepository;
import com.maintflow.repository.WorkOrderLogRepository;
import com.maintflow.repository.WorkOrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkOrderServiceTest {

    @Mock
    private WorkOrderRepository workOrderRepository;

    @Mock
    private WorkOrderLogRepository workOrderLogRepository;

    @Mock
    private MachineRepository machineRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private WorkOrderService workOrderService;

    private User operator;
    private User technician;
    private User manager;
    private Machine activeMachine;
    private Machine downMachine;

    @BeforeEach
    void setUp() {
        operator = User.builder()
                .id(1L)
                .fullName("Ahmet Yılmaz")
                .email("operator@maintflow.com")
                .role(Role.OPERATOR)
                .build();

        technician = User.builder()
                .id(2L)
                .fullName("Mehmet Demir")
                .email("teknisyen@maintflow.com")
                .role(Role.TECHNICIAN)
                .build();

        manager = User.builder()
                .id(3L)
                .fullName("Zeynep Kaya")
                .email("mudur@maintflow.com")
                .role(Role.MANAGER)
                .build();

        activeMachine = Machine.builder()
                .id(10L)
                .code("CNC-02")
                .name("DMG Mori CNC")
                .department("Talaşlı İmalat")
                .status(MachineStatus.ACTIVE)
                .build();

        downMachine = Machine.builder()
                .id(11L)
                .code("CNC-01")
                .name("Mazak Torna")
                .department("Talaşlı İmalat")
                .status(MachineStatus.DOWN)
                .build();
    }

    @Test
    @DisplayName("1. Operatör CRITICAL arıza açtığında makine otomatik DOWN olur ve audit log kaydedilir")
    void createWorkOrder_WhenCritical_SetsMachineDownAndSavesLog() {
        CreateWorkOrderRequest request = new CreateWorkOrderRequest(
                10L, "Ana mil kilitlendi", "Acil duruş gerekti", Priority.CRITICAL
        );

        when(userRepository.findByEmail(operator.getEmail())).thenReturn(Optional.of(operator));
        when(machineRepository.findById(10L)).thenReturn(Optional.of(activeMachine));
        when(workOrderRepository.save(any(WorkOrder.class))).thenAnswer(inv -> {
            WorkOrder wo = inv.getArgument(0);
            wo.setId(100L);
            return wo;
        });

        WorkOrderResponse response = workOrderService.createWorkOrder(request, operator.getEmail());

        assertEquals(WorkOrderStatus.OPEN, response.status());
        assertEquals(MachineStatus.DOWN, activeMachine.getStatus());
        verify(machineRepository).save(activeMachine);

        ArgumentCaptor<WorkOrderLog> logCaptor = ArgumentCaptor.forClass(WorkOrderLog.class);
        verify(workOrderLogRepository).save(logCaptor.capture());
        assertNull(logCaptor.getValue().getFromStatus());
        assertEquals(WorkOrderStatus.OPEN, logCaptor.getValue().getToStatus());
        assertEquals(operator, logCaptor.getValue().getChangedBy());
    }

    @Test
    @DisplayName("2. CRITICAL olmayan arıza açıldığında makine ACTIVE kalmaya devam eder")
    void createWorkOrder_WhenMediumPriority_KeepsMachineActive() {
        CreateWorkOrderRequest request = new CreateWorkOrderRequest(
                10L, "Aydınlatma lambası arızalı", "Kabin içi LED yanmıyor", Priority.MEDIUM
        );

        when(userRepository.findByEmail(operator.getEmail())).thenReturn(Optional.of(operator));
        when(machineRepository.findById(10L)).thenReturn(Optional.of(activeMachine));
        when(workOrderRepository.save(any(WorkOrder.class))).thenAnswer(inv -> {
            WorkOrder wo = inv.getArgument(0);
            wo.setId(101L);
            return wo;
        });

        WorkOrderResponse response = workOrderService.createWorkOrder(request, operator.getEmail());

        assertEquals(WorkOrderStatus.OPEN, response.status());
        assertEquals(MachineStatus.ACTIVE, activeMachine.getStatus());
        verify(machineRepository, never()).save(any());
        verify(workOrderLogRepository).save(any(WorkOrderLog.class));
    }

    @Test
    @DisplayName("3. Teknisyen yeni arıza kaydı açmaya çalışırsa BusinessRuleException fırlatılır")
    void createWorkOrder_WhenTechnicianTries_ThrowsException() {
        CreateWorkOrderRequest request = new CreateWorkOrderRequest(
                10L, "Test", "Açıklama", Priority.LOW
        );
        when(userRepository.findByEmail(technician.getEmail())).thenReturn(Optional.of(technician));

        assertThrows(BusinessRuleException.class,
                () -> workOrderService.createWorkOrder(request, technician.getEmail()));

        verify(workOrderRepository, never()).save(any());
    }

    @Test
    @DisplayName("4. Teknisyen OPEN iş emrini üzerine aldığında durum IN_PROGRESS olur ve log atılır")
    void assignWorkOrder_WhenValid_ChangesStatusToInProgress() {
        WorkOrder openOrder = buildWorkOrder(200L, activeMachine, Priority.HIGH, WorkOrderStatus.OPEN);

        when(userRepository.findByEmail(technician.getEmail())).thenReturn(Optional.of(technician));
        when(workOrderRepository.findByIdWithDetails(200L)).thenReturn(Optional.of(openOrder));
        when(workOrderRepository.save(any(WorkOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        WorkOrderResponse response = workOrderService.assignWorkOrder(200L, technician.getEmail());

        assertEquals(WorkOrderStatus.IN_PROGRESS, response.status());
        assertEquals(technician.getId(), response.assignedToId());

        ArgumentCaptor<WorkOrderLog> logCaptor = ArgumentCaptor.forClass(WorkOrderLog.class);
        verify(workOrderLogRepository).save(logCaptor.capture());
        assertEquals(WorkOrderStatus.OPEN, logCaptor.getValue().getFromStatus());
        assertEquals(WorkOrderStatus.IN_PROGRESS, logCaptor.getValue().getToStatus());
    }

    @Test
    @DisplayName("5. Operatör iş emrini üzerine almaya çalışırsa BusinessRuleException fırlatılır")
    void assignWorkOrder_WhenOperatorTries_ThrowsException() {
        when(userRepository.findByEmail(operator.getEmail())).thenReturn(Optional.of(operator));

        assertThrows(BusinessRuleException.class,
                () -> workOrderService.assignWorkOrder(200L, operator.getEmail()));

        verify(workOrderRepository, never()).save(any());
    }

    @Test
    @DisplayName("6. OPEN durumunda olmayan iş emri tekrar üzerine alınamaz")
    void assignWorkOrder_WhenAlreadyInProgress_ThrowsException() {
        WorkOrder inProgressOrder = buildWorkOrder(201L, activeMachine, Priority.HIGH, WorkOrderStatus.IN_PROGRESS);

        when(userRepository.findByEmail(technician.getEmail())).thenReturn(Optional.of(technician));
        when(workOrderRepository.findByIdWithDetails(201L)).thenReturn(Optional.of(inProgressOrder));

        assertThrows(BusinessRuleException.class,
                () -> workOrderService.assignWorkOrder(201L, technician.getEmail()));

        verify(workOrderRepository, never()).save(any());
    }

    @Test
    @DisplayName("7. Teknisyen çözüm notuyla onaya gönderdiğinde durum PENDING_APPROVAL olur")
    void submitForApproval_WhenValidNote_ChangesStatusToPendingApproval() {
        WorkOrder inProgressOrder = buildWorkOrder(202L, activeMachine, Priority.HIGH, WorkOrderStatus.IN_PROGRESS);
        SubmitApprovalRequest request = new SubmitApprovalRequest("Rulman değiştirildi, test edildi.");

        when(userRepository.findByEmail(technician.getEmail())).thenReturn(Optional.of(technician));
        when(workOrderRepository.findByIdWithDetails(202L)).thenReturn(Optional.of(inProgressOrder));
        when(workOrderRepository.save(any(WorkOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        WorkOrderResponse response = workOrderService.submitForApproval(202L, request, technician.getEmail());

        assertEquals(WorkOrderStatus.PENDING_APPROVAL, response.status());
        assertEquals("Rulman değiştirildi, test edildi.", response.resolutionNote());
        verify(workOrderLogRepository).save(any(WorkOrderLog.class));
    }

    @Test
    @DisplayName("8. Boş çözüm notuyla onaya gönderilemez")
    void submitForApproval_WhenBlankNote_ThrowsException() {
        WorkOrder inProgressOrder = buildWorkOrder(203L, activeMachine, Priority.HIGH, WorkOrderStatus.IN_PROGRESS);
        SubmitApprovalRequest blankRequest = new SubmitApprovalRequest("   ");

        when(userRepository.findByEmail(technician.getEmail())).thenReturn(Optional.of(technician));
        when(workOrderRepository.findByIdWithDetails(203L)).thenReturn(Optional.of(inProgressOrder));

        assertThrows(BusinessRuleException.class,
                () -> workOrderService.submitForApproval(203L, blankRequest, technician.getEmail()));

        verify(workOrderRepository, never()).save(any());
    }

    @Test
    @DisplayName("9. Müdür son kritik arızayı onayladığında iş emri CLOSED ve makine otomatik ACTIVE olur")
    void approveWorkOrder_WhenLastCriticalClosed_SetsMachineActive() {
        WorkOrder pendingCritical = buildWorkOrder(300L, downMachine, Priority.CRITICAL, WorkOrderStatus.PENDING_APPROVAL);

        when(userRepository.findByEmail(manager.getEmail())).thenReturn(Optional.of(manager));
        when(workOrderRepository.findByIdWithDetails(300L)).thenReturn(Optional.of(pendingCritical));
        when(workOrderRepository.save(any(WorkOrder.class))).thenAnswer(inv -> inv.getArgument(0));
        when(workOrderRepository.existsByMachineIdAndPriorityAndStatusNot(
                downMachine.getId(), Priority.CRITICAL, WorkOrderStatus.CLOSED
        )).thenReturn(false);

        WorkOrderResponse response = workOrderService.approveWorkOrder(
                300L, new DecisionNoteRequest("Sorun giderildi, onaylandı."), manager.getEmail()
        );

        assertEquals(WorkOrderStatus.CLOSED, response.status());
        assertNotNull(response.closedAt());
        assertEquals(MachineStatus.ACTIVE, downMachine.getStatus());
        verify(machineRepository).save(downMachine);
        verify(workOrderLogRepository).save(any(WorkOrderLog.class));
    }

    @Test
    @DisplayName("10. Aynı makinede başka açık kritik arıza varsa onay sonrası makine DOWN kalır")
    void approveWorkOrder_WhenAnotherCriticalStillOpen_KeepsMachineDown() {
        WorkOrder pendingCritical = buildWorkOrder(301L, downMachine, Priority.CRITICAL, WorkOrderStatus.PENDING_APPROVAL);

        when(userRepository.findByEmail(manager.getEmail())).thenReturn(Optional.of(manager));
        when(workOrderRepository.findByIdWithDetails(301L)).thenReturn(Optional.of(pendingCritical));
        when(workOrderRepository.save(any(WorkOrder.class))).thenAnswer(inv -> inv.getArgument(0));
        when(workOrderRepository.existsByMachineIdAndPriorityAndStatusNot(
                downMachine.getId(), Priority.CRITICAL, WorkOrderStatus.CLOSED
        )).thenReturn(true);

        WorkOrderResponse response = workOrderService.approveWorkOrder(301L, null, manager.getEmail());

        assertEquals(WorkOrderStatus.CLOSED, response.status());
        assertEquals(MachineStatus.DOWN, downMachine.getStatus());
        verify(machineRepository, never()).save(any());
    }

    @Test
    @DisplayName("11. Onay beklemeyen (OPEN) iş emri doğrudan onaylanamaz")
    void approveWorkOrder_WhenNotPendingApproval_ThrowsException() {
        WorkOrder openOrder = buildWorkOrder(302L, activeMachine, Priority.LOW, WorkOrderStatus.OPEN);

        when(userRepository.findByEmail(manager.getEmail())).thenReturn(Optional.of(manager));
        when(workOrderRepository.findByIdWithDetails(302L)).thenReturn(Optional.of(openOrder));

        assertThrows(BusinessRuleException.class,
                () -> workOrderService.approveWorkOrder(302L, null, manager.getEmail()));

        verify(workOrderRepository, never()).save(any());
    }

    @Test
    @DisplayName("12. Müdür geri bildirim notuyla reddettiğinde iş emri IN_PROGRESS durumuna döner")
    void rejectWorkOrder_WhenValidNote_ReturnsToInProgress() {
        WorkOrder pendingOrder = buildWorkOrder(303L, activeMachine, Priority.HIGH, WorkOrderStatus.PENDING_APPROVAL);

        when(userRepository.findByEmail(manager.getEmail())).thenReturn(Optional.of(manager));
        when(workOrderRepository.findByIdWithDetails(303L)).thenReturn(Optional.of(pendingOrder));
        when(workOrderRepository.save(any(WorkOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        WorkOrderResponse response = workOrderService.rejectWorkOrder(
                303L, new DecisionNoteRequest("Titreşim testi tekrar yapılmalı."), manager.getEmail()
        );

        assertEquals(WorkOrderStatus.IN_PROGRESS, response.status());

        ArgumentCaptor<WorkOrderLog> logCaptor = ArgumentCaptor.forClass(WorkOrderLog.class);
        verify(workOrderLogRepository).save(logCaptor.capture());
        assertEquals(WorkOrderStatus.PENDING_APPROVAL, logCaptor.getValue().getFromStatus());
        assertEquals(WorkOrderStatus.IN_PROGRESS, logCaptor.getValue().getToStatus());
    }

    @Test
    @DisplayName("13. Boş geri bildirim notuyla iş emri reddedilemez")
    void rejectWorkOrder_WhenBlankNote_ThrowsException() {
        WorkOrder pendingOrder = buildWorkOrder(304L, activeMachine, Priority.HIGH, WorkOrderStatus.PENDING_APPROVAL);

        when(userRepository.findByEmail(manager.getEmail())).thenReturn(Optional.of(manager));
        when(workOrderRepository.findByIdWithDetails(304L)).thenReturn(Optional.of(pendingOrder));

        assertThrows(BusinessRuleException.class,
                () -> workOrderService.rejectWorkOrder(304L, new DecisionNoteRequest(""), manager.getEmail()));

        verify(workOrderRepository, never()).save(any());
    }

    private WorkOrder buildWorkOrder(Long id, Machine machine, Priority priority, WorkOrderStatus status) {
        return WorkOrder.builder()
                .id(id)
                .machine(machine)
                .reportedBy(operator)
                .assignedTo(status == WorkOrderStatus.OPEN ? null : technician)
                .title("Örnek Arıza #" + id)
                .description("Test açıklaması")
                .priority(priority)
                .status(status)
                .build();
    }
}
