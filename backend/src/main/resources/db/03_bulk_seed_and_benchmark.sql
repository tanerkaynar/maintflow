-- 1) 50.000 gerçekçi iş emri + ~97.000 partitioned audit log üret
CALL sp_seed_bulk_work_orders(50000);

-- 2) Partition dağılımını ve satır sayılarını kontrol et
SELECT
    tableoid::regclass AS partition_name,
    COUNT(*) AS row_count
FROM work_order_logs
GROUP BY tableoid::regclass
ORDER BY partition_name;

-- 3) BENCHMARK A — Partition Pruning Doğrulaması
EXPLAIN (ANALYZE, BUFFERS)
SELECT COUNT(*)
FROM work_order_logs
WHERE created_at >= '2026-07-01' AND created_at < '2026-10-01';

-- 4) BENCHMARK B — GIN Trigram Index (Ortadan Metin Arama)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, priority, status
FROM work_orders
WHERE LOWER(title) LIKE '%hidrolik%'
ORDER BY created_at DESC
LIMIT 20;

-- 5) BENCHMARK C — Partial Index (Aktif Kritik Arıza Kontrolü)
EXPLAIN (ANALYZE, BUFFERS)
SELECT EXISTS (
    SELECT 1
    FROM work_orders
    WHERE machine_id = 1
      AND priority = 'CRITICAL'
      AND status <> 'CLOSED'
);

-- 6) BENCHMARK D — Stored Function (Makine Bazlı Bakım & MTTR Analitiği)
SELECT * FROM fn_machine_maintenance_stats();
