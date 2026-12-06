# Hotel Room Reservation & Housekeeping System

A single-hotel front-desk application: room type and room inventory, guest register,
reservations with real date-range availability, check-in/check-out tracking, and a
housekeeping task board that controls when a room becomes sellable again.

- **Backend:** Java 17, Spring Boot 3.3 (Spring Web, Spring Data JPA, Bean Validation), Maven
- **Frontend:** Angular 20 (standalone components, Router, HttpClient, reactive forms) + Bootstrap 5
- **Database:** MySQL 8 (InnoDB), schema in `database/schema.sql`, demo rows in `database/sample-data.sql`

No authentication, payments, channel manager, dynamic pricing or multi-property support —
this is deliberately a focused front-desk tool.

---

## Project structure

```
.
├── backend/                 Spring Boot REST API (controller → service → repository)
│   ├── pom.xml
│   └── src/main/java/com/hotel/hms/
│       ├── domain/          JPA entities + enums
│       ├── repository/      Spring Data JPA repositories
│       ├── service/         business rules (availability, overlap, check-in/out, housekeeping)
│       ├── dto/             request/response records with Bean Validation
│       ├── web/             REST controllers
│       ├── exception/       global @RestControllerAdvice + JSON error body
│       └── config/          CORS for the Angular dev server
├── frontend/                Angular app
│   └── src/app/
│       ├── core/            models, typed API services, interceptors, helpers
│       ├── shared/          navbar, data table, status badge, confirm dialog, field error
│       └── features/        dashboard, room-types, rooms, guests, reservations, housekeeping
├── database/
│   ├── schema.sql           tables, PKs, FKs, unique + check constraints
│   └── sample-data.sql      realistic rows (dates relative to today)
├── docs/
│   ├── er-diagram.md/.mmd/.png
│   ├── postman-collection.json
│   └── test-cases.md
├── package.json             convenience scripts
└── .gitignore
```

---

## Prerequisites

| Tool | Version |
| --- | --- |
| JDK | 17 or newer |
| Maven | 3.9+ |
| Node.js | 20.19+, 22.12+ or 24.x (Angular 20 requirement) |
| npm | 10+ |
| MySQL | 8.0+ (InnoDB) |

---

## 1. Database setup

Create the database and an application user (replace the password with your own):

```bash
mysql -u root -p -e "
CREATE DATABASE IF NOT EXISTS hotel_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'hotel_app'@'localhost' IDENTIFIED BY '<your-password>';
GRANT ALL PRIVILEGES ON hotel_management.* TO 'hotel_app'@'localhost';
FLUSH PRIVILEGES;"
```

Load the schema and the sample data:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/sample-data.sql
```

`schema.sql` is idempotent (it drops and recreates the five tables). `sample-data.sql`
clears and reloads demo rows, with dates computed from `CURDATE()` so today's arrivals,
departures and cleaning tasks are always meaningful.

---

## 2. Backend configuration

`backend/src/main/resources/application.properties` uses environment variables with safe
defaults — no real credentials are committed:

| Variable | Default | Purpose |
| --- | --- | --- |
| `DB_URL` | `jdbc:mysql://localhost:3306/hotel_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` | JDBC URL |
| `DB_USERNAME` | `hotel_app` | MySQL user |
| `DB_PASSWORD` | `change-me` | MySQL password (**set this**) |
| `SERVER_PORT` | `8080` | API port |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200,http://127.0.0.1:4200` | Angular dev origins |

`spring.jpa.hibernate.ddl-auto=validate` — the schema is owned by `database/schema.sql`, so
run it before starting the API.

Example (bash):

```bash
export DB_USERNAME=hotel_app
export DB_PASSWORD='<your-password>'
```

---

## 3. Run the backend

```bash
cd backend
mvn clean package -DskipTests
mvn spring-boot:run
# or: java -jar target/hotel-management-1.0.0.jar
```

API is available at `http://localhost:8080/api`. Quick check:

```bash
curl http://localhost:8080/api/dashboard/summary
```

---

## 4. Run the frontend

```bash
cd frontend
npm install
npm start          # ng serve, http://localhost:4200
```

`frontend/proxy.conf.json` forwards `/api` to `http://localhost:8080`, so the browser only
talks to the Angular origin (no CORS issues in development). Start the backend first.

Production build:

```bash
cd frontend
npm run build      # output in frontend/dist/frontend/browser
```

Serve that folder from any static host and reverse-proxy `/api` to the Spring Boot app.

---

## 5. API summary

Base path `/api`. All payloads are JSON. Validation errors return `400` with
`fieldErrors`, business-rule conflicts return `409`, missing records `404`.

| Resource | Endpoints |
| --- | --- |
| Room types | `GET /room-types?search=`, `GET /room-types/{id}`, `POST /room-types`, `PUT /room-types/{id}`, `DELETE /room-types/{id}` |
| Rooms | `GET /rooms?search=&status=&activeOnly=`, `GET /rooms/{id}`, `POST /rooms`, `PUT /rooms/{id}`, `PATCH /rooms/{id}/status?status=`, `DELETE /rooms/{id}` (deactivate), `GET /rooms/availability?from=YYYY-MM-DD&to=YYYY-MM-DD` |
| Guests | `GET /guests?search=`, `GET /guests/{id}`, `POST /guests`, `PUT /guests/{id}`, `DELETE /guests/{id}` |
| Reservations | `GET /reservations?search=`, `GET /reservations/{id}`, `POST /reservations`, `PUT /reservations/{id}` (modify dates/room/guests), `DELETE /reservations/{id}` (cancel), `POST /reservations/{id}/check-in`, `POST /reservations/{id}/check-out`, `POST /reservations/{id}/cancel` |
| Housekeeping | `GET /housekeeping-tasks?status=&date=`, `GET /housekeeping-tasks/{id}`, `POST /housekeeping-tasks`, `PUT /housekeeping-tasks/{id}`, `POST /housekeeping-tasks/{id}/start`, `POST /housekeeping-tasks/{id}/complete`, `DELETE /housekeeping-tasks/{id}` |
| Dashboard | `GET /dashboard/summary` |

Error body:

```json
{
  "timestamp": "2026-12-01T07:49:35.831902559",
  "status": 404,
  "error": "Not Found",
  "message": "Room with id 999999 was not found",
  "path": "/api/rooms/999999"
}
```

Validation failures add `"fieldErrors": { "email": "Email must be a valid address" }`.

A complete Postman collection (every endpoint plus the overlap-rejection case) is in
`docs/postman-collection.json`.

---

## 6. Business rules implemented in services

- **Availability is reservation-based.** `GET /rooms/availability` returns active rooms
  (not `OUT_OF_SERVICE`) that have no `CONFIRMED`/`CHECKED_IN` reservation where
  `existing.checkIn < requested.to` and `existing.checkOut > requested.from`. The stored
  `roomStatus` never decides availability on its own.
- **Overlaps rejected.** Creating or moving a reservation into an overlapping active stay
  returns `409` with the room number and requested range. The row being edited is excluded.
- **Date and occupancy validation.** `checkOutDate` must be after `checkInDate`; `guestCount`
  cannot exceed the room type's `maxOccupancy`; a room must be active and not out of service.
- **Totals.** `totalAmount = nights × room type baseRate` (no dynamic pricing).
- **Auto numbers.** `reservationNumber` = `RSV-YYYYMMDD-NNNN`, `guestCode` = `G-00001`,
  both generated server-side with a uniqueness check.
- **Check-in** (`CONFIRMED` → `CHECKED_IN`) sets the room to `OCCUPIED`; it is refused before
  the arrival date and for rooms out of service.
- **Check-out** (`CHECKED_IN` → `CHECKED_OUT`) sets the room to `CLEANING` and creates (or
  reuses) a `CLEANING` task for that room and reservation.
- **Task completion** sets the task to `COMPLETED` and the room to `AVAILABLE` once no other
  pending/in-progress task exists for that room. `OUT_OF_SERVICE` rooms stay out of service.

### Delete rules

| Entity | Rule |
| --- | --- |
| Room type | Hard delete only when no room references it (`409` otherwise) |
| Room | Soft delete: `DELETE` sets `active = false`; blocked while an active reservation exists |
| Guest | Hard delete only when the guest has no reservations (history is preserved) |
| Reservation | Never hard deleted: `DELETE` cancels a `CONFIRMED` booking; `CHECKED_IN` must be checked out first |
| Housekeeping task | Hard delete allowed (no dependent records) |

---

## 7. Assumptions

- Single property, single currency (USD), dates are hotel-local calendar dates.
- Front-desk staff are trusted: there is no login or role enforcement.
- No early check-in: a reservation can only be checked in on or after its arrival date.
- A room's `roomStatus` is operational state; reservations are the source of truth for availability.
- Housekeeping tasks are created manually by coordinators or automatically at check-out.

## 8. Verification performed

- `mvn clean package -DskipTests` succeeds; the API boots against MySQL 8.0 with
  `ddl-auto=validate` (schema matches entities).
- `ng build` succeeds (production bundle).
- 60 API checks were executed against the running stack (CRUD on all five entities,
  validation failures, overlap rejection, check-in/check-out, housekeeping readiness,
  delete rules, dashboard counts) — see `docs/test-cases.md`.
- The built Angular app was opened in a browser: the dashboard rendered live API data and the
  reservation form listed only available rooms, with no console errors. Other pages were
  compiled but not clicked through manually.
