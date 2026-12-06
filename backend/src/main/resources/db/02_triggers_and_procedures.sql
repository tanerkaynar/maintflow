-- =====================================================================
-- 1. TRIGGER 1: İş Emri Kapanış Koruması ve Otomatik closed_at
-- =====================================================================
CREATE OR REPLACE FUNCTION fn_work_order_guard()
RETURNS TRIGGER AS $$
BEGIN
    -- Kapanmış (CLOSED) bir iş emri doğrudan SQL ile bile tekrar açılamaz
    IF TG_OP = 'UPDATE' AND OLD.status = 'CLOSED' AND NEW.status <> 'CLOSED' THEN
        RAISE EXCEPTION 'DB Kuralı İhlali: Kapanmış (#%) iş emri tekrar açılamaz.', OLD.id;
    END IF;

    -- Durum CLOSED oluyorsa ve closed_at boş bırakıldıysa otomatik zaman damgası bas
    IF NEW.status = 'CLOSED' AND NEW.closed_at IS NULL THEN
        NEW.closed_at := NOW();
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_work_order_guard ON work_orders;
CREATE TRIGGER trg_work_order_guard
    BEFORE INSERT OR UPDATE ON work_orders
    FOR EACH ROW
    EXECUTE FUNCTION fn_work_order_guard();

-- =====================================================================
-- 2. TRIGGER 2: Otomatik Makine Durumu Senkronizasyonu (ACTIVE <-> DOWN)
-- Sadece CRITICAL kayıtlar değiştiğinde tetiklenir ve Partial Index'i kullanır.
-- =====================================================================
CREATE OR REPLACE FUNCTION fn_sync_machine_status()
RETURNS TRIGGER AS $$
DECLARE
    v_has_open_critical BOOLEAN;
BEGIN
    -- Sadece CRITICAL öncelikli kayıtlarda veya durum değiştiğinde çalış
    IF (TG_OP = 'INSERT' AND NEW.priority = 'CRITICAL' AND NEW.status <> 'CLOSED') THEN
        UPDATE machines
        SET status = 'DOWN'
        WHERE id = NEW.machine_id AND status <> 'DOWN';
        RETURN NEW;
    END IF;

    IF (TG_OP = 'UPDATE' AND (OLD.priority = 'CRITICAL' OR NEW.priority = 'CRITICAL')
        AND (OLD.status IS DISTINCT FROM NEW.status OR OLD.priority IS DISTINCT FROM NEW.priority)) THEN

        SELECT EXISTS (
            SELECT 1
            FROM work_orders
            WHERE machine_id = NEW.machine_id
              AND priority = 'CRITICAL'
              AND status <> 'CLOSED'
        ) INTO v_has_open_critical;

        UPDATE machines
        SET status = CASE WHEN v_has_open_critical THEN 'DOWN' ELSE 'ACTIVE' END
        WHERE id = NEW.machine_id
          AND status <> (CASE WHEN v_has_open_critical THEN 'DOWN' ELSE 'ACTIVE' END);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_machine_status ON work_orders;
CREATE TRIGGER trg_sync_machine_status
    AFTER INSERT OR UPDATE ON work_orders
    FOR EACH ROW
    EXECUTE FUNCTION fn_sync_machine_status();

-- =====================================================================
-- 3. STORED FUNCTION: Makine Bazlı Bakım & MTTR Analitik Raporu
-- Covering Index (idx_work_orders_machine_stats) üzerinden yüksek hızla çalışır.
-- =====================================================================
CREATE OR REPLACE FUNCTION fn_machine_maintenance_stats()
RETURNS TABLE (
    machine_id BIGINT,
    machine_code VARCHAR(30),
    machine_name VARCHAR(100),
    department VARCHAR(80),
    machine_status VARCHAR(20),
    total_orders BIGINT,
    open_orders BIGINT,
    critical_orders BIGINT,
    closed_orders BIGINT,
    avg_resolution_hours DOUBLE PRECISION
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        m.id AS machine_id,
        m.code AS machine_code,
        m.name AS machine_name,
        m.department AS department,
        m.status AS machine_status,
        COUNT(w.id) AS total_orders,
        COUNT(w.id) FILTER (WHERE w.status = 'OPEN') AS open_orders,
        COUNT(w.id) FILTER (WHERE w.priority = 'CRITICAL') AS critical_orders,
        COUNT(w.id) FILTER (WHERE w.status = 'CLOSED') AS closed_orders,
        COALESCE(
            ROUND(
                (AVG(EXTRACT(EPOCH FROM (w.closed_at - w.created_at)) / 3600.0)
                    FILTER (WHERE w.status = 'CLOSED' AND w.closed_at IS NOT NULL))::NUMERIC,
                2
            )::DOUBLE PRECISION,
            0.0
        ) AS avg_resolution_hours
    FROM machines m
    LEFT JOIN work_orders w ON w.machine_id = m.id
    GROUP BY m.id, m.code, m.name, m.department, m.status
    ORDER BY total_orders DESC, m.code ASC;
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================================
-- 4. STORED PROCEDURE 1: Toplu Gerçekçi Fabrika Verisi Üretici
-- Kullanım: CALL sp_seed_bulk_work_orders(50000);
-- Hem 12 makineye yayılan gerçekçi arızalar hem de tüm 2024-2026
-- partition'larına dağılan audit log kayıtları üretir.
-- =====================================================================
CREATE OR REPLACE PROCEDURE sp_seed_bulk_work_orders(p_count INT DEFAULT 50000)
LANGUAGE plpgsql
AS $$
DECLARE
    v_operator_id BIGINT;
    v_technician_id BIGINT;
    v_manager_id BIGINT;
    v_machine_ids BIGINT[];
    v_machine_count INT;
    v_start_wo_id BIGINT;
    v_titles TEXT[] := ARRAY[
        'Ana mil (spindle) yüksek titreşim alarmı',
        'Hidrolik pompa yağ basınç düşüklüğü',
        'Soğutma sıvısı debi sensörü arızası',
        'Servo sürücü aşırı akım koruması (Err-412)',
        'Pnömatik valf bloğu hava kaçağı',
        'CNC takım değiştirici (ATC) indeksleme hatası',
        'Lazer kesim kafası odak lensi kirlenmesi',
        'Pres emniyet ışık perdesi senkron kaybı',
        'Redüktör yatak rulmanı aşırı ısınma',
        'Konveyör bant gerdirme sensörü arızası',
        'PLC haberleşme modülü zaman aşımı',
        'Elektrik panosu soğutma fanı arızası',
        'Talaş konveyörü sıkışma ve tork alarmı',
        'Otomatik yağlama ünitesi seviye düşüklüğü',
        'Kalıp bağlama hidrolik kilidi basınç uyarısı'
    ];
    v_resolutions TEXT[] := ARRAY[
        'Arızalı sensör yenisiyle değiştirildi, 30 dk yük testi sorunsuz tamamlandı.',
        'Filtre temizliği ve conta değişimi yapıldı, çalışma basıncı nominal değere döndü.',
        'Rulman seti yenilendi, lazer balans ve titreşim ölçümü limit dahilinde.',
        'Valf bloğu o-ringleri değiştirildi, kaçak testi başarıyla geçildi.',
        'Sürücü parametreleri kalibre edildi ve kablo soket bağlantıları yenilendi.'
    ];
BEGIN
    -- Ek gerçekçi fabrika makinelerini (yoksa) ekle — toplam 12 makine
    INSERT INTO machines (code, name, department, status, created_at)
    VALUES
        ('CNC-03', 'Doosan Puma 2600 Yatay Torna', 'Talaşlı İmalat', 'ACTIVE', NOW()),
        ('CNC-04', 'Haas VF-4 Dikey İşleme Merkezi', 'Talaşlı İmalat', 'ACTIVE', NOW()),
        ('PRS-02', '400 Ton Eksantrik Pres', 'PresHane', 'ACTIVE', NOW()),
        ('PRS-03', '160 Ton Transfer Pres Hattı', 'PresHane', 'ACTIVE', NOW()),
        ('LZR-02', 'Bystronic 6kW Fiber Lazer', 'Sac İşleme', 'ACTIVE', NOW()),
        ('ENJ-01', 'Engel 350T Plastik Enjeksiyon', 'Enjeksiyon', 'ACTIVE', NOW()),
        ('ENJ-02', 'Arburg 220T Enjeksiyon Presi', 'Enjeksiyon', 'ACTIVE', NOW()),
        ('KYN-01', 'Fanuc Robotik Gazaltı Kaynak Hücresi', 'Kaynak Hattı', 'ACTIVE', NOW())
    ON CONFLICT (code) DO NOTHING;

    SELECT id INTO v_operator_id FROM users WHERE role = 'OPERATOR' LIMIT 1;
    SELECT id INTO v_technician_id FROM users WHERE role = 'TECHNICIAN' LIMIT 1;
    SELECT id INTO v_manager_id FROM users WHERE role = 'MANAGER' LIMIT 1;

    IF v_operator_id IS NULL OR v_technician_id IS NULL OR v_manager_id IS NULL THEN
        RAISE EXCEPTION 'Seed için OPERATOR, TECHNICIAN ve MANAGER kullanıcıları bulunamadı.';
    END IF;

    SELECT ARRAY_AGG(id ORDER BY id) INTO v_machine_ids FROM machines;
    v_machine_count := array_length(v_machine_ids, 1);

    SELECT COALESCE(MAX(id), 0) INTO v_start_wo_id FROM work_orders;

    -- Toplu yükleme sırasında makine senkron trigger'ını geçici kapat (sonunda tek seferde senkronlarız)
    ALTER TABLE work_orders DISABLE TRIGGER trg_sync_machine_status;

    -- generate_series ile p_count adet iş emri üret (2024-01-01 ile 2026-12-06 arasına yayılmış)
    INSERT INTO work_orders (
        machine_id,
        reported_by_id,
        assigned_to_id,
        title,
        description,
        priority,
        status,
        resolution_note,
        created_at,
        closed_at
    )
    SELECT
        v_machine_ids[1 + (g % v_machine_count)] AS machine_id,
        CASE WHEN g % 5 = 0 THEN v_manager_id ELSE v_operator_id END AS reported_by_id,
        CASE WHEN st <> 'OPEN' THEN v_technician_id ELSE NULL END AS assigned_to_id,
        v_titles[1 + (g % array_length(v_titles, 1))] || ' [#' || g || ']' AS title,
        'Vardiya kontrolünde tespit edilen arıza kaydı. Makine çalışma saati ve sensör değerleri incelendi (Batch #' || g || ').' AS description,
        pr AS priority,
        st AS status,
        CASE WHEN st IN ('PENDING_APPROVAL', 'CLOSED')
             THEN v_resolutions[1 + (g % array_length(v_resolutions, 1))]
             ELSE NULL END AS resolution_note,
        ct AS created_at,
        CASE WHEN st = 'CLOSED'
             THEN ct + ((1 + (g % 36)) || ' hours')::INTERVAL
             ELSE NULL END AS closed_at
    FROM (
        SELECT
            g,
            -- Geçmiş kayıtların %94'ü CLOSED, güncel kayıtların bir kısmı aktif durumlarda
            CASE
                WHEN g > p_count - 120 THEN
                    CASE (g % 3)
                        WHEN 0 THEN 'OPEN'
                        WHEN 1 THEN 'IN_PROGRESS'
                        ELSE 'PENDING_APPROVAL'
                    END
                ELSE 'CLOSED'
            END AS st,
            CASE
                WHEN g % 10 = 0 THEN 'CRITICAL'
                WHEN g % 4 = 0 THEN 'HIGH'
                WHEN g % 2 = 0 THEN 'MEDIUM'
                ELSE 'LOW'
            END AS pr,
            -- 2024-01-01'den 2026-12-05'e kadar lineer dağıtılmış tarihler (tüm partition'ları doldurur)
            TIMESTAMP '2024-01-01 06:00:00'
                + ((g::DOUBLE PRECISION / GREATEST(p_count, 1)) * INTERVAL '1068 days') AS ct
        FROM generate_series(1, p_count) AS g
    ) gen;

    -- Trigger'ı tekrar aç ve makine durumlarını tek sorguda senkronla
    ALTER TABLE work_orders ENABLE TRIGGER trg_sync_machine_status;

    UPDATE machines m
    SET status = CASE
        WHEN EXISTS (
            SELECT 1 FROM work_orders w
            WHERE w.machine_id = m.id
              AND w.priority = 'CRITICAL'
              AND w.status <> 'CLOSED'
        ) THEN 'DOWN'
        ELSE 'ACTIVE'
    END;

    -- Her yeni iş emri için partition'lara otomatik dağılan Audit Log kayıtları oluştur
    -- 1) Açılış logu (tüm yeni kayıtlar için)
    INSERT INTO work_order_logs (work_order_id, changed_by_id, from_status, to_status, note, created_at)
    SELECT
        w.id,
        w.reported_by_id,
        NULL,
        'OPEN',
        'Arıza kaydı oluşturuldu.',
        w.created_at
    FROM work_orders w
    WHERE w.id > v_start_wo_id;

    -- 2) Kapanış logu (kapanmış olanlar için — ortalama ~2x log hacmi)
    INSERT INTO work_order_logs (work_order_id, changed_by_id, from_status, to_status, note, created_at)
    SELECT
        w.id,
        v_manager_id,
        'PENDING_APPROVAL',
        'CLOSED',
        'Yönetici tarafından onaylandı ve kapatıldı.',
        COALESCE(w.closed_at, w.created_at + INTERVAL '2 hours')
    FROM work_orders w
    WHERE w.id > v_start_wo_id
      AND w.status = 'CLOSED';

    -- Planner istatistiklerini güncelle ki indeksler anında devreye girsin
    ANALYZE machines;
    ANALYZE work_orders;
    ANALYZE work_order_logs;

    RAISE NOTICE '% adet iş emri ve ilgili partition audit logları başarıyla üretildi.', p_count;
END;
$$;

-- =====================================================================
-- 5. STORED PROCEDURE 2: Eski Kapanmış İş Emirlerini Arşivleme Prosedürü
-- Kullanım: CALL sp_archive_old_closed_orders('2025-01-01');
-- =====================================================================
CREATE OR REPLACE PROCEDURE sp_archive_old_closed_orders(p_before_date TIMESTAMP)
LANGUAGE plpgsql
AS $$
DECLARE
    v_archived_count INT;
BEGIN
    WITH moved AS (
        DELETE FROM work_orders
        WHERE status = 'CLOSED'
          AND closed_at < p_before_date
        RETURNING *
    )
    INSERT INTO work_orders_archive (
        id, machine_id, reported_by_id, assigned_to_id,
        title, description, priority, status, resolution_note,
        created_at, closed_at, archived_at
    )
    SELECT
        id, machine_id, reported_by_id, assigned_to_id,
        title, description, priority, status, resolution_note,
        created_at, closed_at, NOW()
    FROM moved
    ON CONFLICT (id) DO NOTHING;

    GET DIAGNOSTICS v_archived_count = ROW_COUNT;
    RAISE NOTICE '% tarihinden eski % adet kapalı iş emri arşivlendi.', p_before_date, v_archived_count;
END;
$$;
