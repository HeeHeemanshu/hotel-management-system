package com.hotel.hms.service;

import com.hotel.hms.domain.BookingStatus;
import com.hotel.hms.domain.Guest;
import com.hotel.hms.domain.HousekeepingTask;
import com.hotel.hms.domain.Reservation;
import com.hotel.hms.domain.Room;
import com.hotel.hms.domain.RoomStatus;
import com.hotel.hms.domain.TaskStatus;
import com.hotel.hms.domain.TaskType;
import com.hotel.hms.dto.ReservationRequest;
import com.hotel.hms.dto.ReservationResponse;
import com.hotel.hms.exception.BusinessException;
import com.hotel.hms.exception.ResourceNotFoundException;
import com.hotel.hms.repository.GuestRepository;
import com.hotel.hms.repository.HousekeepingTaskRepository;
import com.hotel.hms.repository.ReservationRepository;
import com.hotel.hms.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReservationService {

    private static final DateTimeFormatter NUMBER_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final ReservationRepository reservationRepository;
    private final RoomRepository roomRepository;
    private final GuestRepository guestRepository;
    private final HousekeepingTaskRepository housekeepingTaskRepository;

    public ReservationService(ReservationRepository reservationRepository,
                              RoomRepository roomRepository,
                              GuestRepository guestRepository,
                              HousekeepingTaskRepository housekeepingTaskRepository) {
        this.reservationRepository = reservationRepository;
        this.roomRepository = roomRepository;
        this.guestRepository = guestRepository;
        this.housekeepingTaskRepository = housekeepingTaskRepository;
    }

    public List<ReservationResponse> findAll(String search) {
        List<Reservation> rows = (search == null || search.isBlank())
                ? reservationRepository.findAllDetailed()
                : reservationRepository.search(search.trim());
        return rows.stream().map(this::toResponse).toList();
    }

    public ReservationResponse findById(Long id) {
        return toResponse(getDetailed(id));
    }

    @Transactional
    public ReservationResponse create(ReservationRequest request) {
        Guest guest = guestRepository.findById(request.guestId())
                .orElseThrow(() -> ResourceNotFoundException.of("Guest", request.guestId()));
        Room room = getRoom(request.roomId());

        validateBooking(request, room, null);

        Reservation reservation = new Reservation();
        reservation.setReservationNumber(generateReservationNumber());
        reservation.setGuest(guest);
        reservation.setRoom(room);
        reservation.setCheckInDate(request.checkInDate());
        reservation.setCheckOutDate(request.checkOutDate());
        reservation.setGuestCount(request.guestCount());
        reservation.setBookingStatus(BookingStatus.CONFIRMED);
        reservation.setTotalAmount(calculateTotal(room, request));
        return toResponse(reservationRepository.save(reservation));
    }

    /**
     * Full update: used for date modification, room move, guest or
     * occupancy change. Status is never changed here; it follows the
     * check-in / check-out / cancel endpoints.
     */
    @Transactional
    public ReservationResponse update(Long id, ReservationRequest request) {
        Reservation reservation = getDetailed(id);
        BookingStatus status = reservation.getBookingStatus();
        if (status == BookingStatus.CANCELLED) {
            throw BusinessException.conflict("Cancelled reservations cannot be modified");
        }
        if (status == BookingStatus.CHECKED_OUT) {
            throw BusinessException.conflict("Checked-out reservations cannot be modified");
        }

        Guest guest = guestRepository.findById(request.guestId())
                .orElseThrow(() -> ResourceNotFoundException.of("Guest", request.guestId()));
        Room room = getRoom(request.roomId());

        if (status == BookingStatus.CHECKED_IN && !reservation.getRoom().getRoomId().equals(room.getRoomId())) {
            throw BusinessException.conflict(
                    "The guest is already checked in. Check out before moving them to another room.");
        }

        validateBooking(request, room, id);

        reservation.setGuest(guest);
        reservation.setRoom(room);
        reservation.setCheckInDate(request.checkInDate());
        reservation.setCheckOutDate(request.checkOutDate());
        reservation.setGuestCount(request.guestCount());
        reservation.setTotalAmount(calculateTotal(room, request));
        return toResponse(reservationRepository.save(reservation));
    }

    @Transactional
    public ReservationResponse checkIn(Long id) {
        Reservation reservation = getDetailed(id);
        if (reservation.getBookingStatus() != BookingStatus.CONFIRMED) {
            throw BusinessException.conflict("Only CONFIRMED reservations can be checked in. Current status: "
                    + reservation.getBookingStatus());
        }
        if (reservation.getCheckInDate().isAfter(LocalDate.now())) {
            throw BusinessException.conflict("This reservation starts on " + reservation.getCheckInDate()
                    + " and cannot be checked in yet");
        }
        Room room = reservation.getRoom();
        if (!Boolean.TRUE.equals(room.getActive()) || room.getRoomStatus() == RoomStatus.OUT_OF_SERVICE) {
            throw BusinessException.conflict("Room " + room.getRoomNumber() + " is not usable right now");
        }
        reservation.setBookingStatus(BookingStatus.CHECKED_IN);
        room.setRoomStatus(RoomStatus.OCCUPIED);
        roomRepository.save(room);
        return toResponse(reservationRepository.save(reservation));
    }

    /**
     * Check-out: booking -> CHECKED_OUT, room -> CLEANING and a cleaning
     * task is created (or an existing open task for that room is reused).
     */
    @Transactional
    public ReservationResponse checkOut(Long id) {
        Reservation reservation = getDetailed(id);
        if (reservation.getBookingStatus() != BookingStatus.CHECKED_IN) {
            throw BusinessException.conflict("Only CHECKED_IN reservations can be checked out. Current status: "
                    + reservation.getBookingStatus());
        }
        Room room = reservation.getRoom();
        reservation.setBookingStatus(BookingStatus.CHECKED_OUT);
        reservationRepository.save(reservation);

        room.setRoomStatus(RoomStatus.CLEANING);
        roomRepository.save(room);

        List<HousekeepingTask> openTasks = housekeepingTaskRepository.findOpenTasksForRoom(room.getRoomId());
        HousekeepingTask task = openTasks.stream()
                .filter(t -> t.getTaskType() == TaskType.CLEANING)
                .findFirst()
                .orElseGet(HousekeepingTask::new);
        task.setRoom(room);
        task.setReservation(reservation);
        task.setTaskDate(LocalDate.now());
        task.setTaskType(TaskType.CLEANING);
        task.setTaskStatus(TaskStatus.PENDING);
        if (task.getAssignedTo() == null) {
            task.setAssignedTo("Unassigned");
        }
        task.setRemarks("Departure cleaning after check-out of " + reservation.getReservationNumber());
        housekeepingTaskRepository.save(task);

        return toResponse(reservation);
    }

    @Transactional
    public ReservationResponse cancel(Long id) {
        Reservation reservation = getDetailed(id);
        if (reservation.getBookingStatus() == BookingStatus.CHECKED_IN) {
            throw BusinessException.conflict("The guest is checked in. Check out instead of cancelling.");
        }
        if (reservation.getBookingStatus() == BookingStatus.CHECKED_OUT) {
            throw BusinessException.conflict("Checked-out reservations cannot be cancelled");
        }
        if (reservation.getBookingStatus() == BookingStatus.CANCELLED) {
            return toResponse(reservation);
        }
        reservation.setBookingStatus(BookingStatus.CANCELLED);
        return toResponse(reservationRepository.save(reservation));
    }

    /**
     * Reservations are never hard deleted (history must survive):
     * DELETE cancels a CONFIRMED reservation. A checked-in reservation
     * must be checked out first.
     */
    @Transactional
    public void delete(Long id) {
        Reservation reservation = getDetailed(id);
        if (reservation.getBookingStatus() == BookingStatus.CHECKED_IN) {
            throw BusinessException.conflict("Cannot delete a checked-in reservation. Check out first.");
        }
        if (reservation.getBookingStatus() == BookingStatus.CONFIRMED) {
            reservation.setBookingStatus(BookingStatus.CANCELLED);
            reservationRepository.save(reservation);
        }
        // CANCELLED / CHECKED_OUT rows are already closed: DELETE is a no-op that keeps history.
    }

    public ReservationResponse toResponse(Reservation reservation) {
        Room room = reservation.getRoom();
        Guest guest = reservation.getGuest();
        long nights = ChronoUnit.DAYS.between(reservation.getCheckInDate(), reservation.getCheckOutDate());
        return new ReservationResponse(
                reservation.getReservationId(),
                reservation.getReservationNumber(),
                guest.getGuestId(),
                guest.getGuestCode(),
                guest.getFullName(),
                guest.getPhone(),
                room.getRoomId(),
                room.getRoomNumber(),
                room.getRoomType().getRoomTypeId(),
                room.getRoomType().getTypeName(),
                reservation.getCheckInDate(),
                reservation.getCheckOutDate(),
                nights,
                reservation.getGuestCount(),
                reservation.getBookingStatus(),
                reservation.getTotalAmount(),
                reservation.getCreatedAt() == null ? LocalDateTime.now() : reservation.getCreatedAt());
    }

    private void validateBooking(ReservationRequest request, Room room, Long excludeReservationId) {
        if (!request.checkOutDate().isAfter(request.checkInDate())) {
            throw BusinessException.badRequest("Check-out date must be after check-in date");
        }
        if (!Boolean.TRUE.equals(room.getActive())) {
            throw BusinessException.conflict("Room " + room.getRoomNumber() + " is not active");
        }
        if (room.getRoomStatus() == RoomStatus.OUT_OF_SERVICE) {
            throw BusinessException.conflict("Room " + room.getRoomNumber() + " is out of service");
        }
        if (request.guestCount() > room.getRoomType().getMaxOccupancy()) {
            throw BusinessException.badRequest("Room " + room.getRoomNumber() + " ("
                    + room.getRoomType().getTypeName() + ") allows at most "
                    + room.getRoomType().getMaxOccupancy() + " guest(s)");
        }
        long overlaps = reservationRepository.countOverlapping(
                room.getRoomId(), request.checkInDate(), request.checkOutDate(), excludeReservationId);
        if (overlaps > 0) {
            throw BusinessException.conflict("Room " + room.getRoomNumber()
                    + " is already reserved for an overlapping period ("
                    + request.checkInDate() + " to " + request.checkOutDate() + ")");
        }
    }

    private BigDecimal calculateTotal(Room room, ReservationRequest request) {
        long nights = ChronoUnit.DAYS.between(request.checkInDate(), request.checkOutDate());
        return room.getRoomType().getBaseRate().multiply(BigDecimal.valueOf(nights));
    }

    private Room getRoom(Long roomId) {
        return roomRepository.findById(roomId)
                .orElseThrow(() -> ResourceNotFoundException.of("Room", roomId));
    }

    private Reservation getDetailed(Long id) {
        return reservationRepository.findDetailedById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Reservation", id));
    }

    /** Reservation numbers look like RSV-20260415-0001. */
    private String generateReservationNumber() {
        String datePart = LocalDate.now().format(NUMBER_DATE);
        for (int i = 1; i <= 9999; i++) {
            String candidate = "RSV-" + datePart + "-" + String.format("%04d", i);
            if (!reservationRepository.existsByReservationNumber(candidate)) {
                return candidate;
            }
        }
        throw BusinessException.conflict("Unable to generate a unique reservation number");
    }
}
