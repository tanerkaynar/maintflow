package com.maintflow.repository;

import com.maintflow.entity.WorkOrder;
import com.maintflow.entity.enums.Priority;
import com.maintflow.entity.enums.WorkOrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, Long> {

    @Query("""
            SELECT w FROM WorkOrder w
            JOIN FETCH w.machine
            JOIN FETCH w.reportedBy
            LEFT JOIN FETCH w.assignedTo
            WHERE (:status IS NULL OR w.status = :status)
              AND (:priority IS NULL OR w.priority = :priority)
            ORDER BY w.createdAt DESC
            """)
    List<WorkOrder> findFiltered(
            @Param("status") WorkOrderStatus status,
            @Param("priority") Priority priority
    );

    @Query("""
            SELECT w FROM WorkOrder w
            JOIN FETCH w.machine
            JOIN FETCH w.reportedBy
            LEFT JOIN FETCH w.assignedTo
            WHERE w.id = :id
            """)
    Optional<WorkOrder> findByIdWithDetails(@Param("id") Long id);

    long countByStatus(WorkOrderStatus status);

    boolean existsByMachineIdAndPriorityAndStatusNot(Long machineId, Priority priority, WorkOrderStatus status);
}
