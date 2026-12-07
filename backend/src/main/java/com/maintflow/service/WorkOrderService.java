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
import com.maintflow.exception.ResourceNotFoundException;
import com.maintflow.repository.MachineRepository;
import com.maintflow.repository.UserRepository;
import com.maintflow.repository.WorkOrderLogRepository;
import com.maintflow.repository.WorkOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WorkOrderService {

    private final WorkOrderRepository workOrderRepository;
    private final WorkOrderLogRepository workOrderLogRepository;
    private final MachineRepository machineRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<WorkOrderResponse> getWorkOrders(WorkOrderStatus status, Priority priority) {
        return workOrderRepository.findFiltered(status, priority)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkOrderResponse getWorkOrderById(Long id) {
        WorkOrder workOrder = workOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("İş emri bulunamadı: #" + id));
        return toResponse(workOrder);
    }

    @Transactional(readOnly = true)
    public List<WorkOrderLogResponse> getWorkOrderLogs(Long workOrderId) {
        if (!workOrderRepository.existsById(workOrderId)) {
            throw new ResourceNotFoundException("İş emri bulunamadı: #" + workOrderId);
        }
        return workOrderLogRepository.findByWorkOrderIdOrderByCreatedAtAsc(workOrderId)
                .stream()
                .map(log -> new WorkOrderLogResponse(
                        log.getId(),
                        log.getChangedBy().getFullName(),
                        log.getChangedBy().getRole().name(),
                        log.getFromStatus(),
                        log.getToStatus(),
                        log.getNote(),
                        log.getCreatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary() {
        return new DashboardSummaryResponse(
                machineRepository.count(),
                machineRepository.countByStatus(MachineStatus.DOWN),
                workOrderRepository.countByStatus(WorkOrderStatus.OPEN),
                workOrderRepository.countByStatus(WorkOrderStatus.PENDING_APPROVAL)
        );
    }

    // KURAL 1 (OPEN): Sadece OPERATOR veya MANAGER arıza açabilir
    @Transactional
    public WorkOrderResponse createWorkOrder(CreateWorkOrderRequest request, String userEmail) {
        User currentUser = findUserByEmail(userEmail);
        if (currentUser.getRole() != Role.OPERATOR && currentUser.getRole() != Role.MANAGER) {
            throw new BusinessRuleException("Sadece Operatör veya Yönetici yeni arıza kaydı açabilir.");
        }

        Machine machine = machineRepository.findById(request.machineId())
                .orElseThrow(() -> new ResourceNotFoundException("Makine bulunamadı: #" + request.machineId()));

        WorkOrder workOrder = WorkOrder.builder()
                .machine(machine)
                .reportedBy(currentUser)
                .title(request.title().trim())
                .description(request.description().trim())
                .priority(request.priority())
                .status(WorkOrderStatus.OPEN)
                .build();

        WorkOrder saved = workOrderRepository.save(workOrder);

        // KURAL 2: CRITICAL arıza açıldığında makine otomatik DOWN olur
        if (request.priority() == Priority.CRITICAL && machine.getStatus() != MachineStatus.DOWN) {
            machine.setStatus(MachineStatus.DOWN);
            machineRepository.save(machine);
        }

        // KURAL 3: Otomatik Audit Log
        saveLog(saved, currentUser, null, WorkOrderStatus.OPEN, "Yeni arıza kaydı oluşturuldu.");

        return toResponse(saved);
    }

    // KURAL 1 (OPEN -> IN_PROGRESS): Sadece TECHNICIAN üzerine alabilir
    @Transactional
    public WorkOrderResponse assignWorkOrder(Long workOrderId, String userEmail) {
        User technician = findUserByEmail(userEmail);
        if (technician.getRole() != Role.TECHNICIAN) {
            throw new BusinessRuleException("Sadece Teknisyen iş emrini üzerine alabilir.");
        }

        WorkOrder workOrder = findWorkOrderOrThrow(workOrderId);
        if (workOrder.getStatus() != WorkOrderStatus.OPEN) {
            throw new BusinessRuleException("Sadece OPEN durumundaki iş emirleri üzerine alınabilir.");
        }

        WorkOrderStatus previousStatus = workOrder.getStatus();
        workOrder.setAssignedTo(technician);
        workOrder.setStatus(WorkOrderStatus.IN_PROGRESS);
        WorkOrder saved = workOrderRepository.save(workOrder);

        saveLog(saved, technician, previousStatus, WorkOrderStatus.IN_PROGRESS,
                "Teknisyen iş emrini üzerine aldı ve müdahaleye başladı.");

        return toResponse(saved);
    }

    // KURAL 1 (IN_PROGRESS -> PENDING_APPROVAL): Sadece TECHNICIAN boş olmayan çözüm notuyla onaya gönderir
    @Transactional
    public WorkOrderResponse submitForApproval(Long workOrderId, SubmitApprovalRequest request, String userEmail) {
        User technician = findUserByEmail(userEmail);
        if (technician.getRole() != Role.TECHNICIAN) {
            throw new BusinessRuleException("Sadece Teknisyen iş emrini onaya gönderebilir.");
        }

        WorkOrder workOrder = findWorkOrderOrThrow(workOrderId);
        if (workOrder.getStatus() != WorkOrderStatus.IN_PROGRESS) {
            throw new BusinessRuleException("Sadece IN_PROGRESS durumundaki iş emirleri onaya gönderilebilir.");
        }

        if (request == null || request.resolutionNote() == null || request.resolutionNote().isBlank()) {
            throw new BusinessRuleException("Onaya göndermek için çözüm notu boş bırakılamaz.");
        }

        WorkOrderStatus previousStatus = workOrder.getStatus();
        workOrder.setResolutionNote(request.resolutionNote().trim());
        workOrder.setStatus(WorkOrderStatus.PENDING_APPROVAL);
        WorkOrder saved = workOrderRepository.save(workOrder);

        saveLog(saved, technician, previousStatus, WorkOrderStatus.PENDING_APPROVAL,
                "Çözüm notu eklendi ve yönetici onayına gönderildi: " + workOrder.getResolutionNote());

        return toResponse(saved);
    }

    // KURAL 1 (PENDING_APPROVAL -> CLOSED): Sadece MANAGER onaylayıp kapatır
    @Transactional
    public WorkOrderResponse approveWorkOrder(Long workOrderId, DecisionNoteRequest request, String userEmail) {
        User manager = findUserByEmail(userEmail);
        if (manager.getRole() != Role.MANAGER) {
            throw new BusinessRuleException("Sadece Yönetici iş emrini onaylayıp kapatabilir.");
        }

        WorkOrder workOrder = findWorkOrderOrThrow(workOrderId);
        if (workOrder.getStatus() != WorkOrderStatus.PENDING_APPROVAL) {
            throw new BusinessRuleException("Sadece onay bekleyen (PENDING_APPROVAL) iş emirleri kapatılabilir.");
        }

        WorkOrderStatus previousStatus = workOrder.getStatus();
        workOrder.setStatus(WorkOrderStatus.CLOSED);
        workOrder.setClosedAt(LocalDateTime.now());
        WorkOrder saved = workOrderRepository.save(workOrder);

        // KURAL 2: Kritik arıza kapandığında o makinede başka açık kritik arıza yoksa makine ACTIVE olur
        if (workOrder.getPriority() == Priority.CRITICAL) {
            Machine machine = workOrder.getMachine();
            boolean hasOtherCriticalOpen = workOrderRepository.existsByMachineIdAndPriorityAndStatusNot(
                    machine.getId(), Priority.CRITICAL, WorkOrderStatus.CLOSED
            );
            if (!hasOtherCriticalOpen && machine.getStatus() == MachineStatus.DOWN) {
                machine.setStatus(MachineStatus.ACTIVE);
                machineRepository.save(machine);
            }
        }

        String logNote = (request != null && request.note() != null && !request.note().isBlank())
                ? "Yönetici onayladı: " + request.note().trim()
                : "Yönetici tarafından onaylandı ve kapatıldı.";

        saveLog(saved, manager, previousStatus, WorkOrderStatus.CLOSED, logNote);

        return toResponse(saved);
    }

    // KURAL 1 (PENDING_APPROVAL -> IN_PROGRESS): Sadece MANAGER reddedip teknisyene geri gönderir
    @Transactional
    public WorkOrderResponse rejectWorkOrder(Long workOrderId, DecisionNoteRequest request, String userEmail) {
        User manager = findUserByEmail(userEmail);
        if (manager.getRole() != Role.MANAGER) {
            throw new BusinessRuleException("Sadece Yönetici iş emrini reddedebilir.");
        }

        WorkOrder workOrder = findWorkOrderOrThrow(workOrderId);
        if (workOrder.getStatus() != WorkOrderStatus.PENDING_APPROVAL) {
            throw new BusinessRuleException("Sadece onay bekleyen (PENDING_APPROVAL) iş emirleri reddedilebilir.");
        }

        if (request == null || request.note() == null || request.note().isBlank()) {
            throw new BusinessRuleException("Reddetme işlemi için geri bildirim notu girilmelidir.");
        }

        WorkOrderStatus previousStatus = workOrder.getStatus();
        workOrder.setStatus(WorkOrderStatus.IN_PROGRESS);
        WorkOrder saved = workOrderRepository.save(workOrder);

        saveLog(saved, manager, previousStatus, WorkOrderStatus.IN_PROGRESS,
                "Yönetici reddetti ve teknisyene geri gönderdi: " + request.note().trim());

        return toResponse(saved);
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Kullanıcı bulunamadı: " + email));
    }

    private WorkOrder findWorkOrderOrThrow(Long id) {
        return workOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("İş emri bulunamadı: #" + id));
    }

    private void saveLog(WorkOrder workOrder, User actor, WorkOrderStatus from, WorkOrderStatus to, String note) {
        WorkOrderLog logEntry = WorkOrderLog.builder()
                .workOrder(workOrder)
                .changedBy(actor)
                .fromStatus(from)
                .toStatus(to)
                .note(note)
                .build();
        workOrderLogRepository.save(logEntry);
    }

    private WorkOrderResponse toResponse(WorkOrder w) {
        return new WorkOrderResponse(
                w.getId(),
                w.getMachine().getId(),
                w.getMachine().getCode(),
                w.getMachine().getName(),
                w.getMachine().getStatus(),
                w.getReportedBy().getId(),
                w.getReportedBy().getFullName(),
                w.getAssignedTo() != null ? w.getAssignedTo().getId() : null,
                w.getAssignedTo() != null ? w.getAssignedTo().getFullName() : null,
                w.getTitle(),
                w.getDescription(),
                w.getPriority(),
                w.getStatus(),
                w.getResolutionNote(),
                w.getCreatedAt(),
                w.getClosedAt()
        );
    }


    @Transactional(readOnly = true)
    public PageResponse<WorkOrderResponse> getWorkOrdersPaged(
            WorkOrderStatus status,
            Priority priority,
            String search,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String normalizedSearch = (search == null || search.isBlank()) ? "" : search.trim().toLowerCase();

        Page<WorkOrder> result = workOrderRepository.findFilteredPaged(
                status,
                priority,
                normalizedSearch,
                PageRequest.of(safePage, safeSize)
        );

        List<WorkOrderResponse> content = result.getContent()
                .stream()
                .map(this::toResponse)
                .toList();

        return new PageResponse<>(
                content,
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.hasNext(),
                result.hasPrevious()
        );
    }

}
