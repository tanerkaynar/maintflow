package com.maintflow.repository;

import com.maintflow.entity.WorkOrderLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface WorkOrderLogRepository extends JpaRepository<WorkOrderLog, Long> {

    @Query("""
            SELECT l FROM WorkOrderLog l
            JOIN FETCH l.changedBy
            WHERE l.workOrder.id = :workOrderId
            ORDER BY l.createdAt ASC
            """)
    List<WorkOrderLog> findByWorkOrderIdOrderByCreatedAtAsc(@Param("workOrderId") Long workOrderId);
}
