# Entity relationship diagram

Single hotel, five entities. Auto-generated surrogate primary keys, foreign keys
with `ON DELETE RESTRICT` (housekeeping tasks use `ON DELETE SET NULL` for the
optional reservation link), unique constraints on `type_name`, `room_number`,
`guest_code` and `reservation_number`, and `CHECK` constraints for every status
column and for `check_out_date > check_in_date`.

```mermaid
erDiagram
    ROOM_TYPES ||--o{ ROOMS : "categorises"
    GUESTS ||--o{ RESERVATIONS : "books"
    ROOMS ||--o{ RESERVATIONS : "is booked for"
    ROOMS ||--o{ HOUSEKEEPING_TASKS : "requires"
    RESERVATIONS |o--o{ HOUSEKEEPING_TASKS : "may generate"

    ROOM_TYPES {
        BIGINT room_type_id PK
        VARCHAR type_name UK "NOT NULL, unique"
        VARCHAR description
        DECIMAL base_rate "NOT NULL, 10,2"
        INT max_occupancy "NOT NULL"
    }
    ROOMS {
        BIGINT room_id PK
        VARCHAR room_number UK "NOT NULL, unique"
        INT floor "NOT NULL"
        BIGINT room_type_id FK "NOT NULL -> ROOM_TYPES"
        VARCHAR room_status "AVAILABLE | OCCUPIED | CLEANING | OUT_OF_SERVICE"
        BOOLEAN active "NOT NULL, soft delete flag"
    }
    GUESTS {
        BIGINT guest_id PK
        VARCHAR guest_code UK "NOT NULL, generated G-00001"
        VARCHAR full_name "NOT NULL"
        VARCHAR phone "NOT NULL"
        VARCHAR email
        VARCHAR address
        VARCHAR identity_type
        VARCHAR identity_reference
    }
    RESERVATIONS {
        BIGINT reservation_id PK
        VARCHAR reservation_number UK "NOT NULL, generated RSV-YYYYMMDD-0001"
        BIGINT guest_id FK "NOT NULL -> GUESTS"
        BIGINT room_id FK "NOT NULL -> ROOMS"
        DATE check_in_date "NOT NULL"
        DATE check_out_date "NOT NULL, > check_in_date"
        INT guest_count "NOT NULL, <= room type max_occupancy"
        VARCHAR booking_status "CONFIRMED | CHECKED_IN | CHECKED_OUT | CANCELLED"
        DECIMAL total_amount "NOT NULL, 10,2"
        DATETIME created_at "NOT NULL, default now"
    }
    HOUSEKEEPING_TASKS {
        BIGINT task_id PK
        BIGINT room_id FK "NOT NULL -> ROOMS"
        BIGINT reservation_id FK "NULLABLE -> RESERVATIONS"
        DATE task_date "NOT NULL"
        VARCHAR task_type "CLEANING | DEEP_CLEANING | MAINTENANCE | INSPECTION | TURNDOWN"
        VARCHAR assigned_to
        VARCHAR task_status "PENDING | IN_PROGRESS | COMPLETED"
        VARCHAR remarks
        DATETIME created_at "NOT NULL, default now"
    }
```

A rendered PNG version is at `docs/er-diagram.png`.

## Cardinality notes

| Relationship | Cardinality | Optional? | Rule |
| --- | --- | --- | --- |
| RoomType → Room | 1 : N | Room always has a type | A room type cannot be deleted while rooms reference it |
| Guest → Reservation | 1 : N | Reservation always has a guest | Guests with reservations cannot be deleted |
| Room → Reservation | 1 : N | Reservation always has a room | Overlapping CONFIRMED/CHECKED_IN reservations are rejected |
| Room → HousekeepingTask | 1 : N | Task always has a room | Tasks are created manually or automatically at check-out |
| Reservation → HousekeepingTask | 1 : N | **Optional** — tasks can exist for a room without a reservation | `reservation_id` is nullable and `ON DELETE SET NULL` |

## Status flow

```
Reservation: CONFIRMED --check-in--> CHECKED_IN --check-out--> CHECKED_OUT
                    \--cancel--> CANCELLED

Room:        AVAILABLE --check-in--> OCCUPIED --check-out--> CLEANING --task completed--> AVAILABLE
                    \--maintenance--> OUT_OF_SERVICE (stays out of service when a task completes)
```
