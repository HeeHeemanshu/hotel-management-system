package com.hotel.hms.service;

import com.hotel.hms.domain.BookingStatus;
import com.hotel.hms.domain.Room;
import com.hotel.hms.domain.RoomStatus;
import com.hotel.hms.domain.RoomType;
import com.hotel.hms.dto.RoomRequest;
import com.hotel.hms.dto.RoomResponse;
import com.hotel.hms.exception.BusinessException;
import com.hotel.hms.exception.ResourceNotFoundException;
import com.hotel.hms.repository.ReservationRepository;
import com.hotel.hms.repository.RoomRepository;
import com.hotel.hms.repository.RoomTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class RoomService {

    private static final List<BookingStatus> ACTIVE_STATUSES =
            List.of(BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN);

    private final RoomRepository roomRepository;
    private final RoomTypeRepository roomTypeRepository;
    private final ReservationRepository reservationRepository;

    public RoomService(RoomRepository roomRepository,
                       RoomTypeRepository roomTypeRepository,
                       ReservationRepository reservationRepository) {
        this.roomRepository = roomRepository;
        this.roomTypeRepository = roomTypeRepository;
        this.reservationRepository = reservationRepository;
    }

    public List<RoomResponse> findAll(String search, RoomStatus status, Boolean activeOnly) {
        return roomRepository.findAllByOrderByRoomNumberAsc().stream()
                .filter(r -> search == null || search.isBlank()
                        || r.getRoomNumber().toLowerCase().contains(search.toLowerCase())
                        || r.getRoomType().getTypeName().toLowerCase().contains(search.toLowerCase()))
                .filter(r -> status == null || r.getRoomStatus() == status)
                .filter(r -> !Boolean.TRUE.equals(activeOnly) || Boolean.TRUE.equals(r.getActive()))
                .map(this::toResponse)
                .toList();
    }

    public RoomResponse findById(Long id) {
        return toResponse(getEntity(id));
    }

    /**
     * Availability ignores the stored roomStatus: it is computed from
     * reservations that are still active and overlap the requested range.
     */
    public List<RoomResponse> findAvailable(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            throw BusinessException.badRequest("Both 'from' and 'to' dates are required (yyyy-MM-dd)");
        }
        if (!to.isAfter(from)) {
            throw BusinessException.badRequest("'to' must be after 'from'");
        }
        return roomRepository.findAvailableBetween(from, to).stream().map(this::toResponse).toList();
    }

    @Transactional
    public RoomResponse create(RoomRequest request) {
        if (roomRepository.existsByRoomNumberIgnoreCase(request.roomNumber().trim())) {
            throw BusinessException.conflict("Room number '" + request.roomNumber().trim() + "' already exists");
        }
        Room room = new Room();
        room.setActive(Boolean.TRUE);
        apply(room, request);
        return toResponse(roomRepository.save(room));
    }

    @Transactional
    public RoomResponse update(Long id, RoomRequest request) {
        Room room = getEntity(id);
        roomRepository.findByRoomNumberIgnoreCase(request.roomNumber().trim())
                .filter(other -> !other.getRoomId().equals(id))
                .ifPresent(other -> {
                    throw BusinessException.conflict(
                            "Room number '" + request.roomNumber().trim() + "' already exists");
                });
        apply(room, request);
        return toResponse(roomRepository.save(room));
    }

    /**
     * Rooms are soft deleted (active = false) because reservations and
     * housekeeping tasks reference them. A room with an active stay or
     * open housekeeping task cannot be deactivated.
     */
    @Transactional
    public void deactivate(Long id) {
        Room room = getEntity(id);
        if (reservationRepository.existsByRoomRoomIdAndBookingStatusIn(id, ACTIVE_STATUSES)) {
            throw BusinessException.conflict(
                    "Room " + room.getRoomNumber() + " has an active reservation and cannot be deactivated");
        }
        room.setActive(Boolean.FALSE);
        roomRepository.save(room);
    }

    @Transactional
    public RoomResponse setStatus(Long id, RoomStatus status) {
        Room room = getEntity(id);
        if (status == null) {
            throw BusinessException.badRequest("Room status is required");
        }
        if (status == RoomStatus.AVAILABLE
                && reservationRepository.countByRoomAndStatus(id, BookingStatus.CHECKED_IN) > 0) {
            throw BusinessException.conflict(
                    "Room " + room.getRoomNumber() + " is occupied by a checked-in guest");
        }
        room.setRoomStatus(status);
        return toResponse(roomRepository.save(room));
    }

    private Room getEntity(Long id) {
        return roomRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Room", id));
    }

    private void apply(Room room, RoomRequest request) {
        RoomType type = roomTypeRepository.findById(request.roomTypeId())
                .orElseThrow(() -> ResourceNotFoundException.of("Room type", request.roomTypeId()));
        room.setRoomNumber(request.roomNumber().trim().toUpperCase());
        room.setFloor(request.floor());
        room.setRoomType(type);
        if (request.roomStatus() != null) {
            room.setRoomStatus(request.roomStatus());
        }
        if (request.active() != null) {
            room.setActive(request.active());
        }
    }

    private RoomResponse toResponse(Room room) {
        RoomType type = room.getRoomType();
        return new RoomResponse(
                room.getRoomId(),
                room.getRoomNumber(),
                room.getFloor(),
                type.getRoomTypeId(),
                type.getTypeName(),
                type.getBaseRate(),
                type.getMaxOccupancy(),
                room.getRoomStatus(),
                room.getActive());
    }
}
