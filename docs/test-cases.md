# Test cases and results

**Environment used for these runs:** MySQL 8.0.40 (InnoDB), Spring Boot 3.3.4 on JDK 17,
backend `http://localhost:8080`, Angular 20 production build served on the same origin with
`/api` proxied. Data: `database/schema.sql` + `database/sample-data.sql`.

**How they were run:** every API row was executed with scripted HTTP calls against the running
stack (38 checks in the first suite, 20 in the second, plus the ad-hoc delete/404 checks below).
Rows 35–36 were checked in a real browser session. UI pages other than the dashboard and the
reservation form were compiled but not clicked through manually — noted as a limitation.

| Test case | Steps / input | Expected result | Actual result (Pass/Fail) |
| --- | --- | --- | --- |
| Create room type | `POST /api/room-types` `{"typeName":"Twin Room","description":"Two twin beds","baseRate":140.00,"maxOccupancy":2}` | `201 Created` with generated `roomTypeId`, row listed afterwards | `201`, `roomTypeId=5`, appeared in `GET /api/room-types` (5 rows) — **Pass** |
| Read room type by id | `GET /api/room-types/5` | `200` with the stored fields | `200`, `typeName="Twin Room"`, `baseRate=140.00`, `roomCount=0` — **Pass** |
| Update room type | `PUT /api/room-types/{id}` with name "Garden View Twin", rate 165.50, max 3 | `200` with updated values | `200`, `typeName="Garden View Twin"`, `baseRate=165.5`, `maxOccupancy=3` — **Pass** |
| Delete unused room type | Create "Disposable Test Type", then `DELETE /api/room-types/{id}` | `204`, then `404` on read | `204 No Content`; follow-up `GET` returned `404` — **Pass** |
| Delete room type still in use | `DELETE /api/room-types/1` (Standard Double, 3 rooms) | `409 Conflict` with explanation | `409` "Cannot delete room type 'Standard Double' because 3 room(s) still use it…" — **Pass** |
| Create room | `POST /api/rooms` `{"roomNumber":"502","floor":5,"roomTypeId":5,"roomStatus":"AVAILABLE"}` | `201` with generated `roomId` | `201`, room returned with type name and rate — **Pass** |
| Duplicate room number | `POST /api/rooms` with `"roomNumber":"502"` again | `409 Conflict` | `409` "Room number '502' already exists" — **Pass** |
| Update room | `PUT /api/rooms/{id}` changing status to `CLEANING` | `200` with new status | `200`, `roomStatus="CLEANING"` — **Pass** |
| Set room status directly | `PATCH /api/rooms/{id}/status?status=AVAILABLE` | `200` with new status | `200`, `roomStatus="AVAILABLE"` — **Pass** |
| Deactivate room (soft delete) | `DELETE /api/rooms/{id}` for an unbooked room | `204`, room kept with `active=false` | `204`; `GET` returned `active=false` — **Pass** |
| Deactivate occupied room | `DELETE /api/rooms/5` (checked-in reservation) | `409 Conflict` | `409` "Room 202 has an active reservation and cannot be deactivated" — **Pass** |
| Register guest | `POST /api/guests` `{"fullName":"Test Guest","phone":"+1 555 0100","email":"test.guest@example.com",…}` | `201` with generated `guestCode` | `201`, `guestCode="G-00009"` — **Pass** |
| Update guest | `PUT /api/guests/{id}` with new name and email | `200` with updated values | `200`, `fullName="Nora Ahmed Ali"`, `email="nora.ali@example.com"` — **Pass** |
| Invalid guest input | `POST /api/guests` `{"fullName":"A","phone":"12","email":"not-an-email"}` | `400` with field-level errors | `400`, `fieldErrors` contained `fullName`, `phone`, `email` — **Pass** |
| Invalid room type input | `POST /api/room-types` `{"typeName":"","baseRate":-5,"maxOccupancy":0}` | `400` with field errors | `400`, `fieldErrors.typeName` present — **Pass** |
| Invalid room input | `POST /api/rooms` with blank number and non-numeric floor | `400` (JSON parse / validation) | `400 Bad Request` — **Pass** |
| Availability for a free range | `GET /api/rooms/availability?from=<today+8>&to=<today+10>` | `200`, includes room 101 | `200`, returned `101,102,103,201,202,203,301,401,402,501` — **Pass** |
| Availability excludes reserved room | `GET /api/rooms/availability?from=<today>&to=<today+3>` (room 101 booked today→+3) | Room 101 absent | `101` absent from the result — **Pass** |
| Availability invalid range | `GET /api/rooms/availability?from=<today+5>&to=<today+5>` | `400` because `to` must be after `from` | `400 Bad Request` — **Pass** |
| Overlapping reservation rejected | Room 101 already booked +4→+6; `POST /api/reservations` for the same room and range | `409` with a clear message | `409` "Room 101 is already reserved for an overlapping period (2026-12-05 to 2026-12-07)" — **Pass** |
| Check-out before check-in | `POST /api/reservations` with `checkOutDate == checkInDate` | `400` | `400` "Check-out date must be after check-in date" — **Pass** |
| Guest count above occupancy | 5 guests in a max-2 room | `400` with the limit in the message | `400` "Room … allows at most 2 guest(s)" — **Pass** |
| Create valid reservation | 2 nights in a room with rate 140.00 | `201`, generated `reservationNumber`, `totalAmount = 280.00` | `201`, `reservationNumber="RSV-…"`, `totalAmount=280.0` — **Pass** |
| Modify reservation dates | `PUT /api/reservations/{id}` with new dates and room | `200`, availability re-checked | `200`, new `checkInDate` stored, no overlap error — **Pass** |
| Check-in | `POST /api/reservations/2/check-in` (arrival today) | `200`, status `CHECKED_IN`, room `OCCUPIED` | `200`; room 101 returned `OCCUPIED` — **Pass** |
| Duplicate check-in | `POST /api/reservations/2/check-in` again | `409 Conflict` | `409` "Only CONFIRMED reservations can be checked in…" — **Pass** |
| Check-out creates cleaning task | `POST /api/reservations/2/check-out` | `200`, status `CHECKED_OUT`, room `CLEANING`, new pending cleaning task | `200`; room 101 `CLEANING`; task id 7 `CLEANING/PENDING` created — **Pass** |
| Start housekeeping task | `POST /api/housekeeping-tasks/7/start` | `200`, `IN_PROGRESS` | `200`, `taskStatus="IN_PROGRESS"` — **Pass** |
| Complete housekeeping task | `POST /api/housekeeping-tasks/7/complete` | `200`, `COMPLETED`, room becomes `AVAILABLE` | `200`; room 101 `AVAILABLE` — **Pass** |
| Cancel reservation releases room | `POST /api/reservations/{id}/cancel`, then availability for the same range | `200` `CANCELLED`; room available again | `200` `CANCELLED`; availability then included room 601 — **Pass** |
| Delete reservation keeps history | `DELETE /api/reservations/{id}` | `204`, record kept with status `CANCELLED` | `204`; follow-up `GET` returned `bookingStatus="CANCELLED"` — **Pass** |
| Delete guest with reservations | `DELETE /api/guests/1` | `409 Conflict` | `409` "Guest G-00001 has reservations and cannot be deleted…" — **Pass** |
| Unknown id | `GET /api/rooms/999999` | `404` with JSON error body | `404` `{"status":404,"message":"Room with id 999999 was not found","path":"/api/rooms/999999"}` — **Pass** |
| Invalid enum value | `POST /api/housekeeping-tasks` with `"taskType":"NOT_A_TYPE"` | `400 Bad Request` | `400` — **Pass** |
| Task for unknown room | `POST /api/housekeeping-tasks` with `roomId: 999999` | `404` | `404` — **Pass** |
| Dashboard summary | `GET /api/dashboard/summary` on freshly loaded sample data | `200` with occupancy, cleaning, today's arrivals/departures, pending tasks | `200` `{totalRooms:11, activeRooms:11, occupiedRooms:2, cleaningRooms:1, occupancyRate:18.18, todayCheckIns:1, todayCheckOuts:1, pendingTasks:3}` plus the arrival/departure lists — **Pass** |
| UI dashboard renders live data | Open the app root in a browser | Stat cards and arrival/departure tables filled from the API | Rendered 18.18% occupancy, 1 room needing cleaning, 1 arrival and 1 departure row; no console errors — **Pass** |
| UI availability filtering | Open `/reservations/new` with default dates | Room select lists only rooms free for the range | 8 available rooms listed (booked room excluded), guest list loaded, no console errors — **Pass** |
| UI other pages | Room types, rooms, guests, housekeeping board, detail pages | Pages render and call the API | Compiled and routed; **not clicked through manually** (see limitation) — **Not verified** |

## Notes

- The overlap rule uses half-open intervals: a reservation ending on the 7th does not block a
  new one starting on the 7th.
- Soft-deleted rooms keep their housekeeping and reservation history, which is why deleting a
  room type after deactivating its rooms still returns `409` — by design.
- All 58 scripted API checks passed; the only unverified item is manual click-through of the
  remaining UI pages.
