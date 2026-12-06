-- =====================================================================
--  Hotel Room Reservation & Housekeeping System - sample data
--  Dates are relative to CURDATE() so the dashboard is always meaningful.
--  Run AFTER schema.sql:  mysql -u root -p < database/sample-data.sql
-- =====================================================================

USE hotel_management;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE housekeeping_tasks;
TRUNCATE TABLE reservations;
TRUNCATE TABLE rooms;
TRUNCATE TABLE guests;
TRUNCATE TABLE room_types;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Room types
-- ---------------------------------------------------------------------
INSERT INTO room_types (room_type_id, type_name, description, base_rate, max_occupancy) VALUES
(1, 'Standard Double', 'Comfortable room with one queen bed, city view and workspace.', 120.00, 2),
(2, 'Deluxe King', 'Spacious room with king bed, seating area and complimentary breakfast.', 185.00, 3),
(3, 'Executive Suite', 'Separate living room, lounge access and premium amenities.', 320.00, 4),
(4, 'Family Room', 'Two double beds and a sofa bed, ideal for families.', 240.00, 5);

-- ---------------------------------------------------------------------
-- Rooms
-- ---------------------------------------------------------------------
INSERT INTO rooms (room_id, room_number, floor, room_type_id, room_status, active) VALUES
(1, '101', 1, 1, 'AVAILABLE', 1),
(2, '102', 1, 1, 'AVAILABLE', 1),
(3, '103', 1, 1, 'CLEANING', 1),
(4, '201', 2, 2, 'AVAILABLE', 1),
(5, '202', 2, 2, 'OCCUPIED', 1),
(6, '203', 2, 2, 'AVAILABLE', 1),
(7, '301', 3, 3, 'AVAILABLE', 1),
(8, '302', 3, 3, 'OUT_OF_SERVICE', 1),
(9, '401', 4, 4, 'AVAILABLE', 1),
(10, '402', 4, 4, 'AVAILABLE', 1),
(11, '501', 5, 1, 'OCCUPIED', 1);

-- ---------------------------------------------------------------------
-- Guests
-- ---------------------------------------------------------------------
INSERT INTO guests (guest_id, guest_code, full_name, phone, email, address, identity_type, identity_reference) VALUES
(1, 'G-00001', 'Aarav Sharma', '+91 98200 11223', 'aarav.sharma@example.com', '14 Marine Drive, Mumbai', 'Passport', 'P-7721901'),
(2, 'G-00002', 'Emma Wilson', '+44 7700 900123', 'emma.wilson@example.com', '22 Baker Street, London', 'Passport', 'P-3388124'),
(3, 'G-00003', 'Liam O''Connor', '+353 86 123 4567', 'liam.oconnor@example.com', '7 Grafton Street, Dublin', 'Driver License', 'DL-889712'),
(4, 'G-00004', 'Sofia Rossi', '+39 320 555 0198', 'sofia.rossi@example.com', 'Via Roma 45, Milan', 'National ID', 'ID-4512990'),
(5, 'G-00005', 'Chen Wei', '+86 138 0013 8000', 'chen.wei@example.com', '88 Nanjing Road, Shanghai', 'Passport', 'P-9912043'),
(6, 'G-00006', 'Priya Nair', '+91 99870 33445', 'priya.nair@example.com', '3 Jubilee Hills, Hyderabad', 'National ID', 'ID-3382911'),
(7, 'G-00007', 'David Brown', '+1 415 555 0142', 'david.brown@example.com', '560 Market Street, San Francisco', 'Driver License', 'DL-778123'),
(8, 'G-00008', 'Fatima Al Mansoori', '+971 50 123 4567', 'fatima.almansoori@example.com', 'Sheikh Zayed Road, Dubai', 'Passport', 'P-5540987');

-- ---------------------------------------------------------------------
-- Reservations
--  R2/R3 are today's arrivals, R11 departs today, R1 is an in-house stay.
-- ---------------------------------------------------------------------
INSERT INTO reservations (reservation_id, reservation_number, guest_id, room_id, check_in_date, check_out_date, guest_count, booking_status, total_amount) VALUES
(1, 'RSV-20250101-0001', 1, 5, DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 2, 'CHECKED_IN', 555.00),
(2, 'RSV-20250101-0002', 2, 1, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 3 DAY), 2, 'CONFIRMED', 360.00),
(3, 'RSV-20250101-0003', 3, 4, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 1 DAY), 1, 'CONFIRMED', 185.00),
(4, 'RSV-20250101-0004', 4, 3, DATE_SUB(CURDATE(), INTERVAL 3 DAY), CURDATE(), 2, 'CHECKED_OUT', 360.00),
(5, 'RSV-20250101-0005', 5, 7, DATE_ADD(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY), 2, 'CONFIRMED', 960.00),
(6, 'RSV-20250101-0006', 6, 6, DATE_ADD(CURDATE(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 3, 'CONFIRMED', 370.00),
(7, 'RSV-20250101-0007', 7, 9, DATE_SUB(CURDATE(), INTERVAL 10 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY), 4, 'CHECKED_OUT', 720.00),
(8, 'RSV-20250101-0008', 8, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 2, 'CONFIRMED', 120.00),
(9, 'RSV-20250101-0009', 1, 10, DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY), 2, 'CANCELLED', 480.00),
(10, 'RSV-20250101-0010', 3, 1, DATE_ADD(CURDATE(), INTERVAL 4 DAY), DATE_ADD(CURDATE(), INTERVAL 6 DAY), 1, 'CONFIRMED', 240.00),
(11, 'RSV-20250101-0011', 5, 11, DATE_SUB(CURDATE(), INTERVAL 2 DAY), CURDATE(), 2, 'CHECKED_IN', 240.00);

-- ---------------------------------------------------------------------
-- Housekeeping tasks
-- ---------------------------------------------------------------------
INSERT INTO housekeeping_tasks (task_id, room_id, reservation_id, task_date, task_type, assigned_to, task_status, remarks) VALUES
(1, 3, 4, CURDATE(), 'CLEANING', 'Maria Lopez', 'PENDING', 'Departure cleaning after check-out of RSV-20250101-0004'),
(2, 7, NULL, CURDATE(), 'INSPECTION', 'Deepa Nair', 'IN_PROGRESS', 'Pre-arrival inspection for suite'),
(3, 6, NULL, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'DEEP_CLEANING', 'Maria Lopez', 'COMPLETED', 'Carpet and upholstery deep clean'),
(4, 8, NULL, CURDATE(), 'MAINTENANCE', 'Facilities Team', 'PENDING', 'Air-conditioning compressor replacement'),
(5, 9, 7, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'CLEANING', 'Ahmed Khan', 'COMPLETED', 'Post-departure cleaning'),
(6, 6, 6, CURDATE(), 'TURNDOWN', 'Unassigned', 'PENDING', 'Evening turndown before arrival');
