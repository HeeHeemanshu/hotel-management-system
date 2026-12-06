package com.hotel.hms.service;

import com.hotel.hms.domain.BookingStatus;
import com.hotel.hms.domain.RoomStatus;
import com.hotel.hms.domain.TaskStatus;
import com.hotel.hms.dto.DashboardSummary;
import com.hotel.hms.dto.ReservationResponse;
import com.hotel.hms.repository.HousekeepingTaskRepository;
import com.hotel.hms.repository.ReservationRepository;
import com.hotel.hms.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final RoomRepository roomRepository;
    private final ReservationRepository reservationRepository;
    private final HousekeepingTaskRepository taskRepository;
    private final ReservationService reservationService;

    public DashboardService(RoomRepository roomRepository,
                            ReservationRepository reservationRepository,
                            HousekeepingTaskRepository taskRepository,
                            ReservationService reservationService) {
        this.roomRepository = roomRepository;
        this.reservationRepository = reservationRepository;
        this.taskRepository = taskRepository;
        this.reservationService = reservationService;
    }

    public DashboardSummary summary() {
        LocalDate today = LocalDate.now();

        long totalRooms = roomRepository.count();
        long activeRooms = roomRepository.countByActiveTrue();
        long occupied = roomRepository.countByActiveTrueAndRoomStatus(RoomStatus.OCCUPIED);
        long available = roomRepository.countByActiveTrueAndRoomStatus(RoomStatus.AVAILABLE);
        long cleaning = roomRepository.countByActiveTrueAndRoomStatus(RoomStatus.CLEANING);
        long outOfService = roomRepository.countByActiveTrueAndRoomStatus(RoomStatus.OUT_OF_SERVICE);

        double occupancyRate = activeRooms == 0
                ? 0.0
                : Math.round((occupied * 10000.0) / activeRooms) / 100.0;

        List<ReservationResponse> arrivals = reservationRepository.findArrivalsOn(today).stream()
                .map(reservationService::toResponse)
                .toList();
        List<ReservationResponse> departures = reservationRepository.findDeparturesOn(today).stream()
                .map(reservationService::toResponse)
                .toList();

        return new DashboardSummary(
                totalRooms,
                activeRooms,
                occupied,
                available,
                cleaning,
                outOfService,
                occupancyRate,
                reservationRepository.countByCheckInDateAndBookingStatus(today, BookingStatus.CONFIRMED),
                reservationRepository.countByCheckOutDateAndBookingStatus(today, BookingStatus.CHECKED_IN),
                taskRepository.countByTaskStatus(TaskStatus.PENDING),
                taskRepository.countByTaskStatus(TaskStatus.IN_PROGRESS),
                taskRepository.countByTaskStatusAndTaskDate(TaskStatus.COMPLETED, today),
                arrivals,
                departures);
    }
}
