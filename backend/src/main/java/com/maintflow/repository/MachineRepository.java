package com.maintflow.repository;

import com.maintflow.entity.Machine;
import com.maintflow.entity.enums.MachineStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface MachineRepository extends JpaRepository<Machine, Long> {
    Optional<Machine> findByCode(String code);
    long countByStatus(MachineStatus status);

    @Query(value = """
            SELECT
                machine_id,
                machine_code,
                machine_name,
                department,
                machine_status,
                total_orders,
                open_orders,
                critical_orders,
                closed_orders,
                avg_resolution_hours
            FROM fn_machine_maintenance_stats()
            """, nativeQuery = true)
    List<Object[]> fetchMachineMaintenanceStatsRaw();
}
