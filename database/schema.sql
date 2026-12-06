-- =====================================================================
--  Hotel Room Reservation & Housekeeping System
--  Schema for MySQL 8.0 (InnoDB)
--
--  Usage:
--    mysql -u root -p < database/schema.sql
--    mysql -u root -p < database/sample-data.sql
-- =====================================================================

CREATE DATABASE IF NOT EXISTS hotel_management
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE hotel_management;

-- Drop in child-to-parent order so foreign keys never block the reset.
DROP TABLE IF EXISTS housekeeping_tasks;
DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS rooms;
DROP TABLE IF EXISTS guests;
DROP TABLE IF EXISTS room_types;

-- ---------------------------------------------------------------------
-- 1. room_types  (RoomType 1 --- N Room)
-- ---------------------------------------------------------------------
CREATE TABLE room_types (
    room_type_id  BIGINT       NOT NULL AUTO_INCREMENT,
    type_name     VARCHAR(80)  NOT NULL,
    description   VARCHAR(255) NULL,
    base_rate     DECIMAL(10,2) NOT NULL,
    max_occupancy INT          NOT NULL,
    PRIMARY KEY (room_type_id),
    UNIQUE KEY uk_room_types_type_name (type_name),
    CONSTRAINT chk_room_types_base_rate CHECK (base_rate >= 0),
    CONSTRAINT chk_room_types_max_occupancy CHECK (max_occupancy BETWEEN 1 AND 20)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. rooms  (Room 1 --- N Reservation, Room 1 --- N HousekeepingTask)
-- ---------------------------------------------------------------------
CREATE TABLE rooms (
    room_id      BIGINT      NOT NULL AUTO_INCREMENT,
    room_number  VARCHAR(10) NOT NULL,
    floor        INT         NOT NULL,
    room_type_id BIGINT      NOT NULL,
    room_status  VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    active       TINYINT(1)  NOT NULL DEFAULT 1,
    PRIMARY KEY (room_id),
    UNIQUE KEY uk_rooms_room_number (room_number),
    KEY idx_rooms_room_type (room_type_id),
    CONSTRAINT fk_rooms_room_type FOREIGN KEY (room_type_id)
        REFERENCES room_types (room_type_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_rooms_status CHECK (room_status IN ('AVAILABLE', 'OCCUPIED', 'CLEANING', 'OUT_OF_SERVICE')),
    CONSTRAINT chk_rooms_floor CHECK (floor BETWEEN -5 AND 200)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. guests  (Guest 1 --- N Reservation)
-- ---------------------------------------------------------------------
CREATE TABLE guests (
    guest_id           BIGINT       NOT NULL AUTO_INCREMENT,
    guest_code         VARCHAR(20)  NOT NULL,
    full_name          VARCHAR(120) NOT NULL,
    phone              VARCHAR(20)  NOT NULL,
    email              VARCHAR(120) NULL,
    address            VARCHAR(255) NULL,
    identity_type      VARCHAR(40)  NULL,
    identity_reference VARCHAR(60)  NULL,
    PRIMARY KEY (guest_id),
    UNIQUE KEY uk_guests_guest_code (guest_code),
    KEY idx_guests_full_name (full_name),
    KEY idx_guests_phone (phone)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. reservations
-- ---------------------------------------------------------------------
CREATE TABLE reservations (
    reservation_id     BIGINT       NOT NULL AUTO_INCREMENT,
    reservation_number VARCHAR(24)  NOT NULL,
    guest_id           BIGINT       NOT NULL,
    room_id            BIGINT       NOT NULL,
    check_in_date      DATE         NOT NULL,
    check_out_date     DATE         NOT NULL,
    guest_count        INT          NOT NULL,
    booking_status     VARCHAR(20)  NOT NULL DEFAULT 'CONFIRMED',
    total_amount       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (reservation_id),
    UNIQUE KEY uk_reservations_number (reservation_number),
    KEY idx_reservations_guest (guest_id),
    KEY idx_reservations_room_dates (room_id, check_in_date, check_out_date),
    KEY idx_reservations_status (booking_status),
    CONSTRAINT fk_reservations_guest FOREIGN KEY (guest_id)
        REFERENCES guests (guest_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_reservations_room FOREIGN KEY (room_id)
        REFERENCES rooms (room_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_reservations_dates CHECK (check_out_date > check_in_date),
    CONSTRAINT chk_reservations_guest_count CHECK (guest_count >= 1),
    CONSTRAINT chk_reservations_status CHECK (booking_status IN ('CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. housekeeping_tasks (Room 1 --- N HousekeepingTask,
--                        Reservation 0/1 --- N HousekeepingTask  [optional])
-- ---------------------------------------------------------------------
CREATE TABLE housekeeping_tasks (
    task_id        BIGINT       NOT NULL AUTO_INCREMENT,
    room_id        BIGINT       NOT NULL,
    reservation_id BIGINT       NULL,
    task_date      DATE         NOT NULL,
    task_type      VARCHAR(30)  NOT NULL,
    assigned_to    VARCHAR(120) NULL,
    task_status    VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    remarks        VARCHAR(255) NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (task_id),
    KEY idx_tasks_room (room_id),
    KEY idx_tasks_reservation (reservation_id),
    KEY idx_tasks_status (task_status),
    CONSTRAINT fk_tasks_room FOREIGN KEY (room_id)
        REFERENCES rooms (room_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_tasks_reservation FOREIGN KEY (reservation_id)
        REFERENCES reservations (reservation_id)
        ON UPDATE RESTRICT ON DELETE SET NULL,
    CONSTRAINT chk_tasks_type CHECK (task_type IN ('CLEANING', 'DEEP_CLEANING', 'MAINTENANCE', 'INSPECTION', 'TURNDOWN')),
    CONSTRAINT chk_tasks_status CHECK (task_status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
