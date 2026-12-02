package com.maintflow.repository;

import com.maintflow.entity.Machine;
import com.maintflow.entity.enums.MachineStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface MachineRepository extends JpaRepository<Machine, Long> {
    Optional<Machine> findByCode(String code);
    long countByStatus(MachineStatus status);
}
