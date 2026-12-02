package com.maintflow.config;

import com.maintflow.entity.*;
import com.maintflow.entity.enums.*;
import com.maintflow.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final MachineRepository machineRepository;
    private final WorkOrderRepository workOrderRepository;
    private final WorkOrderLogRepository workOrderLogRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Veritabanında mevcut veriler bulundu, seed işlemi atlanıyor.");
            return;
        }

        log.info("MaintFlow örnek fabrika verileri yükleniyor...");

        String defaultPassword = passwordEncoder.encode("123456");

        User operator = userRepository.save(User.builder()
                .fullName("Ahmet Yılmaz (Operatör)")
                .email("operator@maintflow.com")
                .passwordHash(defaultPassword)
                .role(Role.OPERATOR)
                .build());

        User technician = userRepository.save(User.builder()
                .fullName("Mehmet Demir (Bakım Teknisyeni)")
                .email("teknisyen@maintflow.com")
                .passwordHash(defaultPassword)
                .role(Role.TECHNICIAN)
                .build());

        User manager = userRepository.save(User.builder()
                .fullName("Zeynep Kaya (Bakım Müdürü)")
                .email("mudur@maintflow.com")
                .passwordHash(defaultPassword)
                .role(Role.MANAGER)
                .build());

        Machine cnc01 = machineRepository.save(Machine.builder()
                .code("CNC-01")
                .name("Mazak Quick Turn CNC Torna")
                .department("Talaşlı İmalat")
                .status(MachineStatus.DOWN) // Kritik açık arıza nedeniyle DOWN
                .build());

        Machine cnc02 = machineRepository.save(Machine.builder()
                .code("CNC-02")
                .name("DMG Mori 5-Eksen İşleme Merkezi")
                .department("Talaşlı İmalat")
                .status(MachineStatus.ACTIVE)
                .build());

        Machine prs01 = machineRepository.save(Machine.builder()
                .code("PRS-01")
                .name("250 Ton Hidrolik Pres")
                .department("PresHane")
                .status(MachineStatus.ACTIVE)
                .build());

        Machine lzr01 = machineRepository.save(Machine.builder()
                .code("LZR-01")
                .name("Trumpf Fiber Lazer Kesim")
                .department("Sac İşleme")
                .status(MachineStatus.ACTIVE)
                .build());

        // 1. Kritik ve Açık Arıza (CNC-01 duruşta)
        WorkOrder wo1 = workOrderRepository.save(WorkOrder.builder()
                .machine(cnc01)
                .reportedBy(operator)
                .title("Ana mil (spindle) yüksek titreşim ve ısı uyarısı")
                .description("Vardiya başlangıcında 4000 RPM üzerinde aşırı titreşim ve alarm kodu 204 verdi, hat durduruldu.")
                .priority(Priority.CRITICAL)
                .status(WorkOrderStatus.OPEN)
                .build());

        workOrderLogRepository.save(WorkOrderLog.builder()
                .workOrder(wo1)
                .changedBy(operator)
                .fromStatus(null)
                .toStatus(WorkOrderStatus.OPEN)
                .note("Operatör tarafından kritik arıza kaydı oluşturuldu.")
                .build());

        // 2. Teknisyen Üzerinde Devam Eden Arıza
        WorkOrder wo2 = workOrderRepository.save(WorkOrder.builder()
                .machine(prs01)
                .reportedBy(operator)
                .assignedTo(technician)
                .title("Hidrolik yağ basınç dalgalanması")
                .description("Baskı stroğu sırasında manometrede 15 bar düşüş gözlemleniyor.")
                .priority(Priority.HIGH)
                .status(WorkOrderStatus.IN_PROGRESS)
                .build());

        workOrderLogRepository.saveAll(List.of(
                WorkOrderLog.builder()
                        .workOrder(wo2)
                        .changedBy(operator)
                        .fromStatus(null)
                        .toStatus(WorkOrderStatus.OPEN)
                        .note("Arıza kaydı açıldı.")
                        .build(),
                WorkOrderLog.builder()
                        .workOrder(wo2)
                        .changedBy(technician)
                        .fromStatus(WorkOrderStatus.OPEN)
                        .toStatus(WorkOrderStatus.IN_PROGRESS)
                        .note("Teknisyen iş emrini üzerine aldı, valf bloğu kontrol ediliyor.")
                        .build()
        ));

        // 3. Müdür Onayı Bekleyen İş Emri
        WorkOrder wo3 = workOrderRepository.save(WorkOrder.builder()
                .machine(cnc02)
                .reportedBy(operator)
                .assignedTo(technician)
                .title("Soğutma sıvısı pompası debi düşüklüğü")
                .description("Kesici uç soğutma basıncı yetersiz uyarısı.")
                .priority(Priority.MEDIUM)
                .status(WorkOrderStatus.PENDING_APPROVAL)
                .resolutionNote("Pompa filtresi temizlendi, contalar yenilendi ve 30 dk test kesimi sorunsuz tamamlandı.")
                .build());

        workOrderLogRepository.saveAll(List.of(
                WorkOrderLog.builder()
                        .workOrder(wo3)
                        .changedBy(operator)
                        .fromStatus(null)
                        .toStatus(WorkOrderStatus.OPEN)
                        .note("Arıza kaydı açıldı.")
                        .build(),
                WorkOrderLog.builder()
                        .workOrder(wo3)
                        .changedBy(technician)
                        .fromStatus(WorkOrderStatus.OPEN)
                        .toStatus(WorkOrderStatus.IN_PROGRESS)
                        .note("Müdahale başlatıldı.")
                        .build(),
                WorkOrderLog.builder()
                        .workOrder(wo3)
                        .changedBy(technician)
                        .fromStatus(WorkOrderStatus.IN_PROGRESS)
                        .toStatus(WorkOrderStatus.PENDING_APPROVAL)
                        .note("Onarım tamamlandı, yönetici onayına gönderildi.")
                        .build()
        ));

        log.info("Seed işlemi tamamlandı: 3 kullanıcı, 4 makine, 3 iş emri oluşturuldu.");
    }
}
