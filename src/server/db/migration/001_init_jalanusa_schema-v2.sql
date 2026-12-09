-- ============================================================================
-- File        : 001_init_jalanusa_schema-v2.sql
-- Project     : JalaNusa v2.0 (Tech League 2026 - GDGOC IPB)
-- Description : Initial PostgreSQL Database Schema (Normalized to 3NF)
--               Covers Master Data, Auto-Sync Market & Marine Weather,
--               Trip Planning (HITL), Check-In (Self-Updating), Last Known GPS,
--               Overdue Watchdog, Telegram Notifications, Live Agent Trace,
--               as well as Asynchronous Jobs & Job Traces.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. MASTER DATA & PENGGUNA (TANPA ADMIN MANUAL)
-- ============================================================================

CREATE TABLE ports (
    port_id SERIAL PRIMARY KEY,
    port_name VARCHAR(100) NOT NULL UNIQUE, -- cth: Dermaga Pelabuhanratu
    latitude DECIMAL(9, 6) NOT NULL,
    longitude DECIMAL(9, 6) NOT NULL
);

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,        -- cth: Pak Budi
    role VARCHAR(20) NOT NULL CHECK (role IN ('NELAYAN', 'PETUGAS_DERMAGA')),
    phone_number VARCHAR(20) UNIQUE,
    is_demo_account BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE vessels (
    vessel_id SERIAL PRIMARY KEY,
    owner_id INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    home_port_id INT NOT NULL REFERENCES ports(port_id) ON DELETE RESTRICT,
    vessel_name VARCHAR(100) NOT NULL,      -- cth: KM Bahari 02
    engine_hp INT NOT NULL CHECK (engine_hp > 0),
    fuel_consumption_l_per_km DECIMAL(6, 2) NOT NULL CHECK (fuel_consumption_l_per_km > 0),
    box_capacity_kg DECIMAL(8, 2) NOT NULL CHECK (box_capacity_kg > 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE fishing_zones (
    zone_id SERIAL PRIMARY KEY,
    zone_code VARCHAR(20) NOT NULL UNIQUE,  -- cth: ZONA_B
    zone_name VARCHAR(100) NOT NULL,        -- cth: Perairan Teluk Timur
    center_lat DECIMAL(9, 6) NOT NULL,
    center_lng DECIMAL(9, 6) NOT NULL
);

CREATE TABLE fish_species (
    fish_id SERIAL PRIMARY KEY,
    common_name VARCHAR(100) NOT NULL UNIQUE -- cth: Tongkol, Cakalang
);

CREATE TABLE checklist_items (
    item_id SERIAL PRIMARY KEY,
    item_name VARCHAR(150) NOT NULL UNIQUE,
    category VARCHAR(30) NOT NULL CHECK (category IN ('BEKAL', 'ALAT_TANGKAP', 'KESELAMATAN'))
);

-- Relasi M:N untuk rekomendasi otomatis alat tangkap berdasarkan target ikan
CREATE TABLE fish_checklist_mappings (
    fish_id INT NOT NULL REFERENCES fish_species(fish_id) ON DELETE CASCADE,
    item_id INT NOT NULL REFERENCES checklist_items(item_id) ON DELETE CASCADE,
    PRIMARY KEY (fish_id, item_id)
);

-- ============================================================================
-- 2. DATA PASAR (AUTO-SYNC) & CUACA LAUT (OPEN-METEO MARINE API)
-- ============================================================================

CREATE TABLE fish_market_prices (
    price_id SERIAL PRIMARY KEY,
    fish_id INT NOT NULL REFERENCES fish_species(fish_id) ON DELETE CASCADE,
    port_id INT NOT NULL REFERENCES ports(port_id) ON DELETE CASCADE,
    price_per_kg NUMERIC(12, 2) NOT NULL CHECK (price_per_kg >= 0),
    effective_date DATE NOT NULL,
    data_source VARCHAR(100) NOT NULL,      -- cth: auto_sync_tpi_api
    synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (fish_id, port_id, effective_date)
);

CREATE TABLE zone_fish_seasons (
    zone_id INT NOT NULL REFERENCES fishing_zones(zone_id) ON DELETE CASCADE,
    fish_id INT NOT NULL REFERENCES fish_species(fish_id) ON DELETE CASCADE,
    month_number SMALLINT NOT NULL CHECK (month_number BETWEEN 1 AND 12),
    baseline_catch_kg DECIMAL(8, 2) NOT NULL CHECK (baseline_catch_kg >= 0),
    PRIMARY KEY (zone_id, fish_id, month_number)
);

CREATE TABLE weather_snapshots (
    weather_id SERIAL PRIMARY KEY,
    zone_id INT NOT NULL REFERENCES fishing_zones(zone_id) ON DELETE CASCADE,
    wave_height_m DECIMAL(4, 2) NOT NULL CHECK (wave_height_m >= 0),
    wind_speed_knots DECIMAL(5, 2) NOT NULL CHECK (wind_speed_knots >= 0),
    precipitation_mm DECIMAL(6, 2) NOT NULL CHECK (precipitation_mm >= 0),
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE, -- Untuk tombol demo "Simulasi Badai"
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. OPERASIONAL PELAYARAN, HITL & CHECK-IN
-- ============================================================================

CREATE TABLE trips (
    trip_id SERIAL PRIMARY KEY,
    vessel_id INT NOT NULL REFERENCES vessels(vessel_id) ON DELETE RESTRICT,
    captain_id INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    departure_port_id INT NOT NULL REFERENCES ports(port_id) ON DELETE RESTRICT,
    target_zone_id INT NOT NULL REFERENCES fishing_zones(zone_id) ON DELETE RESTRICT,
    fuel_liters DECIMAL(8, 2) NOT NULL CHECK (fuel_liters > 0),
    fuel_price_per_liter NUMERIC(10, 2) NOT NULL CHECK (fuel_price_per_liter >= 0),
    ice_kg DECIMAL(8, 2) NOT NULL CHECK (ice_kg >= 0),
    ice_price_per_kg NUMERIC(10, 2) NOT NULL CHECK (ice_price_per_kg >= 0),
    planned_departure_at TIMESTAMPTZ NOT NULL,
    estimated_return_at TIMESTAMPTZ NOT NULL,
    overdue_tolerance_minutes INT NOT NULL DEFAULT 90 CHECK (overdue_tolerance_minutes > 0),
    estimated_gross_revenue NUMERIC(14, 2) NOT NULL CHECK (estimated_gross_revenue >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (
        status IN ('DRAFT', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', 'CANCELLED')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (estimated_return_at > planned_departure_at)
);

-- Relasi M:N karena satu pelayaran bisa menargetkan >1 jenis ikan (cth: Tongkol & Cakalang)
CREATE TABLE trip_target_fishes (
    trip_id INT NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
    fish_id INT NOT NULL REFERENCES fish_species(fish_id) ON DELETE RESTRICT,
    PRIMARY KEY (trip_id, fish_id)
);

-- Ceklis bekal & alat tangkap interaktif per pelayaran
CREATE TABLE trip_checklists (
    trip_id INT NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
    item_id INT NOT NULL REFERENCES checklist_items(item_id) ON DELETE RESTRICT,
    is_checked BOOLEAN NOT NULL DEFAULT FALSE,
    checked_at TIMESTAMPTZ,
    PRIMARY KEY (trip_id, item_id)
);

-- Dipisah 1:1 dari tabel trips agar tidak ada kolom NULL untuk pelayaran yang belum pulang
CREATE TABLE trip_checkins (
    trip_id INT PRIMARY KEY REFERENCES trips(trip_id) ON DELETE CASCADE,
    checked_in_by INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT, -- Nakhoda atau Petugas Dermaga
    actual_return_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actual_profit NUMERIC(14, 2) NOT NULL
);

-- ============================================================================
-- 4. KESELAMATAN (LAST KNOWN GPS & WATCHDOG), NOTIFIKASI & LIVE AGENT TRACE
-- ============================================================================

CREATE TABLE trip_gps_logs (
    gps_log_id BIGSERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
    latitude DECIMAL(9, 6) NOT NULL,
    longitude DECIMAL(9, 6) NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE watchdog_alerts (
    alert_id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
    weather_id INT NOT NULL REFERENCES weather_snapshots(weather_id) ON DELETE RESTRICT,
    last_gps_log_id BIGINT REFERENCES trip_gps_logs(gps_log_id) ON DELETE SET NULL,
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE, -- Untuk tombol demo "Simulasi Telat Pulang"
    resolution_status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (
        resolution_status IN ('OPEN', 'VERIFIED_ARRIVED', 'ESCALATED_SAR')
    ),
    verified_by INT REFERENCES users(user_id) ON DELETE RESTRICT, -- HITL Petugas Dermaga
    verified_at TIMESTAMPTZ,
    verification_notes TEXT
);

CREATE TABLE telegram_notifications (
    notification_id BIGSERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
    notification_type VARCHAR(20) NOT NULL CHECK (
        notification_type IN ('DEPARTURE', 'ARRIVAL', 'OVERDUE_ALERT')
    ),
    external_message_id VARCHAR(100),
    delivery_status VARCHAR(20) NOT NULL CHECK (delivery_status IN ('SENT', 'FAILED')),
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE agent_trace_logs (
    trace_id BIGSERIAL PRIMARY KEY,
    session_id UUID NOT NULL,
    trip_id INT REFERENCES trips(trip_id) ON DELETE SET NULL,
    step_order SMALLINT NOT NULL,
    tool_name VARCHAR(60) NOT NULL,         -- Memetakan 8 fungsi Tool Calling AI
    status VARCHAR(20) NOT NULL CHECK (
        status IN ('PROCESSING', 'COMPLETED', 'WAITING_HITL', 'ALARM_ACTIVE', 'FAILED')
    ),
    payload_metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. BACKGROUND JOBS & JOB TRACES (EKSEKUSI ASINKRON & OBSERVABILITAS)
-- ============================================================================

CREATE TABLE jobs (
    job_id BIGSERIAL PRIMARY KEY,
    job_type VARCHAR(50) NOT NULL CHECK (
        job_type IN (
            'AUTO_SYNC_MARKET',
            'TRIP_PLANNING',
            'OVERDUE_WATCHDOG',
            'TELEGRAM_DISPATCH',
            'PROFIT_CALIBRATION'
        )
    ),
    trip_id INT REFERENCES trips(trip_id) ON DELETE SET NULL,
    triggered_by INT REFERENCES users(user_id) ON DELETE SET NULL, -- NULL jika dipicu cron/sistem otomatis
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (
        status IN ('PENDING', 'RUNNING', 'WAITING_HITL', 'COMPLETED', 'FAILED', 'CANCELLED')
    ),
    payload JSONB,
    result JSONB,
    error_message TEXT,
    attempt_count SMALLINT NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    max_attempts SMALLINT NOT NULL DEFAULT 3 CHECK (max_attempts > 0),
    scheduled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (completed_at IS NULL OR started_at IS NULL OR completed_at >= started_at)
);

CREATE TABLE job_traces (
    job_trace_id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL REFERENCES jobs(job_id) ON DELETE CASCADE,
    step_order SMALLINT NOT NULL CHECK (step_order > 0),
    step_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (
        status IN ('STARTED', 'COMPLETED', 'WAITING_HITL', 'FAILED', 'SKIPPED')
    ),
    message TEXT,
    trace_metadata JSONB,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ,
    UNIQUE (job_id, step_order),
    CHECK (finished_at IS NULL OR finished_at >= started_at)
);

-- ============================================================================
-- 6. INDEXING UNTUK PERFORMA QUERY
-- ============================================================================

CREATE INDEX idx_gps_trip_time ON trip_gps_logs (trip_id, recorded_at DESC);
CREATE INDEX idx_trips_active_return ON trips (status, estimated_return_at);
CREATE INDEX idx_trace_session ON agent_trace_logs (session_id, step_order);
CREATE INDEX idx_jobs_status_scheduled ON jobs (status, scheduled_at);
CREATE INDEX idx_jobs_trip ON jobs (trip_id) WHERE trip_id IS NOT NULL;
CREATE INDEX idx_job_traces_job_step ON job_traces (job_id, step_order);

-- ============================================================================
-- 7. DATABASE VIEWS (PENGGANTI KOLOM TURUNAN AGAR TETAP 3NF)
-- ============================================================================

-- View Status Cuaca & Keamanan Otomatis (menghindari ketergantungan transitif)
CREATE VIEW v_zone_weather_status AS
SELECT
    w.weather_id,
    w.zone_id,
    w.wave_height_m,
    w.wind_speed_knots,
    w.precipitation_mm,
    w.is_simulated,
    w.recorded_at,
    CASE
        WHEN w.wave_height_m < 1.2 THEN 'HIJAU_AMAN'
        WHEN w.wave_height_m <= 1.8 THEN 'KUNING_WASPADA'
        ELSE 'MERAH_BAHAYA'
    END AS safety_status
FROM weather_snapshots w;

-- View Kalibrasi Mandiri (Self-Updating) Profit Aktual per Zona
CREATE VIEW v_zone_profit_calibration AS
SELECT
    t.target_zone_id AS zone_id,
    COUNT(tc.trip_id) AS completed_trips_count,
    AVG(tc.actual_profit) AS avg_actual_profit,
    AVG(
        t.estimated_gross_revenue - (
            (t.fuel_liters * t.fuel_price_per_liter) +
            (t.ice_kg * t.ice_price_per_kg)
        )
    ) AS avg_estimated_net_profit
FROM trips t
JOIN trip_checkins tc ON t.trip_id = tc.trip_id
GROUP BY t.target_zone_id;

COMMIT;
