package com.maintflow.repository;

import com.maintflow.entity.WorkOrder;
import com.maintflow.entity.enums.Priority;
import com.maintflow.entity.enums.WorkOrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long> {
    List<WorkOrder> findAllByOrderByCreatedAtDesc();
    long countByStatus(WorkOrderStatus status);
    boolean existsByMachineIdAndPriorityAndStatusNot(Long machineId, Priority priority, WorkOrderStatus status);
}
