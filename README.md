# MaintFlow - Fabrika Arıza, Bakım ve Onay Takip Sistemi

[![Backend CI](https://github.com/tanerkaynar/maintflow/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/tanerkaynar/maintflow/actions/workflows/backend-ci.yml)
![Java](https://img.shields.io/badge/Java-17%2F21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.0-brightgreen)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED)

**MaintFlow**, üretim tesislerindeki makine arızalarının bildirilmesi, bakım teknisyenleri tarafından müdahale edilmesi ve bakım yöneticisi onayıyla kapatılması süreçlerini rol tabanlı (RBAC) ve denetlenebilir (Audit Trail) şekilde yöneten uçtan uca (Full-Stack) bir bakım yönetim sistemidir (CMMS).

Proje; **100.000+ iş emri** ve **~200.000 denetim izi (audit log)** kaydı altında milisaniyelik sorgu performansı sunacak şekilde, servis katmanı ve PostgreSQL veritabanı katmanında **çift katmanlı iş kuralı korumasıyla** tasarlanmıştır.

---

## Canlı Demo & Hızlı Test

- **Canlı Web Uygulaması (Vercel):** https://maintflow-gamma.vercel.app
- **Canlı REST API & Swagger UI (Render):** https://maintflow-api-o657.onrender.com/swagger-ui/index.html

> **Not (Cold Start):** Backend servisi Render ücretsiz katmanında barındırıldığı için uzun süre istek gelmediğinde ilk giriş isteği **20–50 saniye** sürebilir. Sunucu uyandıktan sonra tüm işlemler anlık yanıt verir.

### Tek Tıkla Demo Hesapları

Giriş ekranında şifre yazmadan ilgili butonlara tıklayarak 3 farklı rolü doğrudan test edebilirsiniz (tüm hesapların şifresi: `123456`):

| Rol | E-posta | Şifre | Yetki Kapsamı |
| :--- | :--- | :--- | :--- |
| **Operatör** | `operator@maintflow.com` | `123456` | Yeni arıza kaydı açar, tüm iş emirlerini, MTTR analitiğini ve audit logları izler |
| **Bakım Teknisyeni** | `teknisyen@maintflow.com` | `123456` | `OPEN` arızaları üzerine alır, zorunlu çözüm notuyla yönetici onayına gönderir |
| **Bakım Müdürü** | `mudur@maintflow.com` | `123456` | Onay bekleyen arızaları onaylar/reddeder, arıza açar, parkura yeni makine ekler |

---

## Ekran Görüntüleri

<table>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/01-login.png" alt="Giriş Ekranı" width="100%" /><br />
      <sub><b>1. Giriş Ekranı & Tek Tıkla Rol Seçimi</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/02-dashboard-kpi-machines.png" alt="Dashboard ve Makine Parkuru" width="100%" /><br />
      <sub><b>2. Canlı Dashboard & Makine Parkuru Durumu</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/03-work-orders-search-pagination.png" alt="100.000+ Kayıt Arama ve Sayfalama" width="100%" /><br />
      <sub><b>3. 100.000+ Kayıt Üzerinde Canlı Arama & Sayfalama</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/04-detail-actions-audit-log.png" alt="İş Emri Detay ve Audit Log" width="100%" /><br />
      <sub><b>4. Rol Bazlı İş Emri Aksiyonları & Audit Timeline</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="screenshots/05-mttr-analytics.png" alt="MTTR Analitik Tablosu" width="75%" /><br />
      <sub><b>5. PostgreSQL Fonksiyonu Destekli MTTR Analitik Tablosu</b></sub>
    </td>
  </tr>
</table>

  ## Demo

https://github.com/user-attachments/assets/175af60f-2a7d-47e3-ad21-c06c6c50bcc7

---

## Sistem Mimarisi & Teknoloji Yığını

Sistem, monorepo yapısında stateless REST API mimarisiyle tasarlanmıştır. İstemci tarafındaki tüm veri akışları JWT doğrulaması ve rol bazlı yetkilendirme (`@PreAuthorize`) üzerinden merkezi backend ve optimize edilmiş PostgreSQL katmanıyla haberleşir.

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   React & TypeScript Web Paneli (Vercel)                   │
│      [Vite, Tailwind CSS v4, Axios JWT Interceptor, Debounced Search]      │
└──────────────────────────────────────┬─────────────────────────────────────┘
                                       │ (HTTPS / REST + Bearer JWT)
                                       ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                Java Backend - Spring Boot REST API (Render)                │
│  [JWT & RBAC, State Machine, GlobalExceptionHandler, Multi-Stage Docker]   │
└──────────────────────────────────────┬─────────────────────────────────────┘
                                       │ (JPA / Native SQL / PL/pgSQL)
                                       ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                   Neon Tech Cloud PostgreSQL 16 Database                   │
│  [Range Partitioning, 5 İndeks Stratejisi, Triggers, Stored Functions/SP]  │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## Özellikler

### Java API (Backend)

- **Stateless JWT & RBAC Güvenliği:** `BCryptPasswordEncoder`, JJWT (`HS256`) ve Spring Security `@EnableMethodSecurity` ile uç noktalar rol bazında korunur.
- **Çift Katmanlı İş Kuralı Koruması:** Durum geçişleri ve makine durumu senkronizasyonu hem `WorkOrderService` (`@Transactional`) hem de veritabanı trigger'ları üzerinden garanti altına alınır.
- **N+1 Sorgu Önleme & Server-Side Pagination:** İlişkisel sorgularda `JOIN FETCH` kullanılır; 100.000+ kayıt `Pageable` ve özel `countQuery` ile 20'şer kayıtlık sayfalar halinde sunulur.
- **Merkezi Hata Yönetimi & OpenAPI:** `GlobalExceptionHandler` (`@RestControllerAdvice`) ile tüm doğrulama, yetki ve iş kuralı hataları standart JSON formatında döner; Swagger UI üzerinde Bearer JWT yetkilendirmesi hazırdır.

### PostgreSQL İleri Seviye Veri Mühendisliği

- **Declarative Range Partitioning:** En hızlı büyüyen `work_order_logs` tablosu `created_at` kolonuna göre yıllık ve çeyreklik partition'lara bölünmüştür (`2024`, `2025`, `2026_q1..q4`, `2027`, `default`).
- **5 Farklı İndeksleme Stratejisi:** Composite B-Tree (sıralı sayfalama ve durum/öncelik filtreleri), Partial Index (sadece aktif kritik arızalar), Covering Index (`INCLUDE` ile MTTR hesaplama), GIN Trigram (`pg_trgm` ile ortadan metin araması) ve Partitioned Index.
- **PL/pgSQL Triggers, Stored Functions & Procedures:**
  - `trg_work_order_guard`: `CLOSED` kayıtların doğrudan SQL ile bile tekrar açılmasını engeller, `closed_at` damgasını garanti eder.
  - `trg_sync_machine_status`: Kritik arıza durumlarına göre `machines.status` kolonunu doğrudan veritabanında senkronlar.
  - `fn_machine_maintenance_stats()`: Makine bazlı toplam/açık/kritik/kapalı arıza sayılarını ve **MTTR (Ortalama Onarım Süresi - saat)** değerlerini hesaplayıp Dashboard'a sunar.
  - `sp_seed_bulk_work_orders(p_count)` & `sp_archive_old_closed_orders(p_before_date)`: Toplu veri üretimi ve CTE (`DELETE ... RETURNING`) ile atomik arşivleme sağlar.

### React & TypeScript Web Paneli (Frontend)

- **Canlı Dashboard & Makine Parkuru:** 4 özet KPI kartı, 12 makinenin anlık `Çalışıyor / Duruşta` şeridi ve PostgreSQL fonksiyonundan beslenen makine bazlı **MTTR Analitik** tablosu.
- **Debounced Arama & Sayfalama:** 100.000+ iş emri içinde 300ms debounce'lu canlı arama, durum/öncelik filtreleri ve sunucu taraflı sayfalama.
- **Rol Bazlı Dinamik Aksiyonlar & Audit Timeline:** Detay modalında yalnızca oturum açan rolün yetkili olduğu aksiyon butonları görünür; altta iş emrinin kronolojik denetim izi listelenir.

---

## İş Akışları ve Süreç Yönetimi

### Rol Bazlı Durum Makinesi (State Machine)

```text
[OPEN]  (OPERATOR veya MANAGER yeni arıza açar)
   │
   │  PATCH /api/work-orders/{id}/assign  (TECHNICIAN)
   ▼
[IN_PROGRESS] ◄──────────────────────────────────────────┐
   │                                                     │
   │  PATCH /api/work-orders/{id}/submit-approval        │  PATCH /api/work-orders/{id}/reject
   │  (TECHNICIAN + zorunlu çözüm notu)                  │  (MANAGER + zorunlu ret notu)
   ▼                                                     │
[PENDING_APPROVAL] ──────────────────────────────────────┘
   │
   │  PATCH /api/work-orders/{id}/approve  (MANAGER)
   ▼
[CLOSED]  (closed_at atanır, tekrar açılamaz)
```

- **Otomatik Makine Duruşu (`ACTIVE` ↔ `DOWN`):** Bir makineye `CRITICAL` öncelikli arıza açıldığında makine otomatik `DOWN` olur. Kritik arıza onaylanıp `CLOSED` olduğunda aynı makineye ait başka açık kritik arıza yoksa makine otomatik `ACTIVE` durumuna döner.
- **Atomik Denetim İzi (Audit Trail):** Her durum geçişi, aynı transaction içinde kullanıcı, eski/yeni durum, zaman damgası ve açıklama notuyla partitioned `work_order_logs` tablosuna işlenir.

---

## PostgreSQL Performans & `EXPLAIN ANALYZE` Sonuçları

Canlı Neon PostgreSQL 16 ortamında **12 makine**, **100.003 iş emri** ve **199.767 partitioned audit log** kaydı üzerinde alınan gerçek ölçümler:

### `work_order_logs` Partition Dağılımı (Toplam: 199.767 Satır)

| Partition Adı | Satır Sayısı |
| :--- | :---: |
| `work_order_logs_2024` | 68.420 |
| `work_order_logs_2025` | 68.352 |
| `work_order_logs_2026_q1` | 16.852 |
| `work_order_logs_2026_q2` | 17.040 |
| `work_order_logs_2026_q3` | 17.230 |
| `work_order_logs_2026_q4` | 11.873 |

### Gerçek `EXPLAIN (ANALYZE, BUFFERS)` Benchmark Özeti

| Sorgu Senaryosu | Planlayıcı Kararı / Kullanılan Yapı | Okunan Buffer / Detay | Süre (`Execution Time`) |
| :--- | :--- | :--- | :---: |
| **Q3 2026 Audit Log Sayımı** (199.767 satır içinden) | **Partition Pruning** → yalnızca `work_order_logs_2026_q3` (17.230 satır) tarandı | `shared hit=255` | **3.715 ms** |
| **Sayfalamalı + Metin Filtreli Liste** (`'%hidrolik%'`, `LIMIT 20`, 100.003 satır) | `Index Scan using idx_work_orders_created_desc` (sadece 136 satır okunup 20 kayıt döndü) | `shared hit=137` | **0.179 ms** |
| **Aktif Kritik Arıza Kontrolü** (`machine_id = 1`) | **Index Only Scan** (`idx_work_orders_active_critical` Partial Index) | `Heap Fetches: 0`, `shared hit=5` | **0.057 ms** |

---

## REST API Özeti

| Metot | Endpoint | Yetkili Roller | Açıklama |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Giriş yapar, JWT ve kullanıcı bilgisini döner |
| `GET` | `/api/auth/me` | Tüm roller | Oturum açmış kullanıcının bilgisini döner |
| `GET` | `/api/dashboard/summary` | Tüm roller | Makine ve iş emri KPI özetleri |
| `GET` | `/api/dashboard/machine-stats` | Tüm roller | `fn_machine_maintenance_stats()` ile makine bazlı MTTR analitiği |
| `GET` | `/api/machines` | Tüm roller | Makine parkurunu listeler |
| `POST` | `/api/machines` | `MANAGER` | Yeni makine ekler |
| `GET` | `/api/work-orders` | Tüm roller | Sayfalamalı (`page`, `size`), filtreli (`status`, `priority`) ve aramalı (`search`) liste |
| `GET` | `/api/work-orders/{id}` | Tüm roller | İş emri detaylarını getirir |
| `GET` | `/api/work-orders/{id}/logs` | Tüm roller | İş emrinin partitioned audit log geçmişini getirir |
| `POST` | `/api/work-orders` | `OPERATOR`, `MANAGER` | Yeni arıza açar (`CRITICAL` ise makine `DOWN` olur) |
| `PATCH` | `/api/work-orders/{id}/assign` | `TECHNICIAN` | `OPEN` kaydı üzerine alır (`IN_PROGRESS`) |
| `PATCH` | `/api/work-orders/{id}/submit-approval` | `TECHNICIAN` | Çözüm notuyla onaya gönderir (`PENDING_APPROVAL`) |
| `PATCH` | `/api/work-orders/{id}/approve` | `MANAGER` | Onaylayıp kapatır (`CLOSED`; başka kritik yoksa makine `ACTIVE` olur) |
| `PATCH` | `/api/work-orders/{id}/reject` | `MANAGER` | Geri bildirim notuyla teknisyene geri gönderir (`IN_PROGRESS`) |

---

## Otomatik Testler & CI Pipeline

- **15 JUnit 5 + Mockito Birim Testi** (`backend/src/test/java/com/maintflow/service/`):
  - `WorkOrderServiceTest` (13 test): Kritik arıza makine duruş/açılış kuralları, yetkisiz rol blokajı, geçersiz durum geçişleri, boş çözüm/ret notu kontrolleri ve audit log üretimi.
  - `MachineServiceTest` (2 test): Makine kodu normalizasyonu ve mükerrer kod engeli.
- **GitHub Actions CI (`.github/workflows/backend-ci.yml`):** `main` dalına `backend/**` içeren her push ve pull request'te tüm testler otomatik olarak koşulur.

---

## Kullanılan Teknolojiler

- **Java 17/21 & Spring Boot 4.2.0:** Merkezi REST API, Spring Security (JWT + RBAC), Spring Data JPA ve Bean Validation katmanlarının geliştirilmesinde kullanıldı.
- **PostgreSQL 16 (Neon Tech & Docker):** Range Partitioning, çoklu indeksleme (B-Tree, Partial, Covering, GIN Trigram), PL/pgSQL trigger ve stored function/procedure altyapısında kullanıldı.
- **React, TypeScript, Vite & Tailwind CSS v4:** Rol bazlı dinamik dashboard, modal akışları ve sunucu taraflı sayfalamalı web arayüzünün geliştirilmesinde kullanıldı.
- **JUnit 5, Mockito & GitHub Actions:** İş kurallarının veritabanından bağımsız birim testleri ve sürekli entegrasyon (CI) doğrulaması için kullanıldı.
- **Docker, Render & Vercel:** Multi-stage container build (`-Xmx384m`) ve tam bulut canlı yayın mimarisinde kullanıldı.

---

## Öğrenilenler ve Deneyimler

- **Büyük Veri ve Sorgu Planlayıcı Davranışı:** 100.000+ iş emri ve ~200.000 audit log üzerinde `EXPLAIN (ANALYZE, BUFFERS)` analizleri yaparak Partition Pruning, Partial Index (`Heap Fetches: 0`) ve `LIMIT` sorgularında PostgreSQL planlayıcısının maliyet bazlı indeks seçimlerini pratikte gözlemledim.
- **Çift Katmanlı Veri Bütünlüğü:** Kritik iş kurallarını sadece uygulama koduna bırakmayıp PostgreSQL trigger'larıyla veritabanı seviyesinde de koruyarak tutarlılığı artırmayı uyguladım.
- **Uçtan Uca Canlı Yayın ve CI Disiplini:** Monorepo yapısında Docker multi-stage build, CORS/ortam değişkeni yönetimi, GitHub Actions CI ve Neon + Render + Vercel entegrasyonunu sıfırdan üretim ortamına taşıdım.


---

## Nasıl Çalıştırılır?

### Ön Gereksinimler

- Java 17+ (veya 21)
- Node.js 18+ ve npm
- Docker & Docker Compose

### 1. Veritabanı Katmanı (PostgreSQL 16)

Proje kök dizininde:

```bash
docker compose up -d
```

### 2. Sunucu Katmanı (İlk Açılış & Tablo Oluşturma)

```bash
cd backend

# Windows PowerShell:
$env:DDL_AUTO="update"; .\mvnw spring-boot:run

# Linux / macOS:
# DDL_AUTO=update ./mvnw spring-boot:run
```

- İlk açılışta `DataSeeder` 3 demo kullanıcı, 4 makine ve 3 örnek iş emrini otomatik oluşturur.
- Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. İleri Seviye PostgreSQL Yapıları & Toplu Veri (Opsiyonel Benchmark)

Proje kök dizininde 3 SQL betiğini sırayla uygulayın:

**Windows (PowerShell):**

```powershell
Get-Content backend\src\main\resources\db\01_partitioning_and_indexing.sql | docker exec -i maintflow-db psql -U maintflow -d maintflow_db
Get-Content backend\src\main\resources\db\02_triggers_and_procedures.sql   | docker exec -i maintflow-db psql -U maintflow -d maintflow_db
Get-Content backend\src\main\resources\db\03_bulk_seed_and_benchmark.sql   | docker exec -i maintflow-db psql -U maintflow -d maintflow_db
```

**Linux / macOS:**

```bash
docker exec -i maintflow-db psql -U maintflow -d maintflow_db < backend/src/main/resources/db/01_partitioning_and_indexing.sql
docker exec -i maintflow-db psql -U maintflow -d maintflow_db < backend/src/main/resources/db/02_triggers_and_procedures.sql
docker exec -i maintflow-db psql -U maintflow -d maintflow_db < backend/src/main/resources/db/03_bulk_seed_and_benchmark.sql
```

*(Bu adımdan sonra backend normal `.\mvnw spring-boot:run` komutuyla `DDL_AUTO: none` modunda çalıştırılır.)*

### 4. Web Arayüzü Katmanı (Frontend)

Yeni bir terminalde:

```bash
cd frontend
npm install
npm run dev
```

- Uygulama: `http://localhost:5173`

### 5. Birim Testleri

```bash
cd backend
./mvnw test   # Windows: .\mvnw test
```
