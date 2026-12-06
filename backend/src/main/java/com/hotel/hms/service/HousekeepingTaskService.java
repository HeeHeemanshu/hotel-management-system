package com.hotel.hms.service;

import com.hotel.hms.domain.HousekeepingTask;
import com.hotel.hms.domain.Reservation;
import com.hotel.hms.domain.Room;
import com.hotel.hms.domain.RoomStatus;
import com.hotel.hms.domain.TaskStatus;
import com.hotel.hms.dto.HousekeepingTaskRequest;
import com.hotel.hms.dto.HousekeepingTaskResponse;
import com.hotel.hms.exception.BusinessException;
import com.hotel.hms.exception.ResourceNotFoundException;
import com.hotel.hms.repository.HousekeepingTaskRepository;
import com.hotel.hms.repository.ReservationRepository;
import com.hotel.hms.repository.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class HousekeepingTaskService {

    private final HousekeepingTaskRepository taskRepository;
    private final RoomRepository roomRepository;
    private final ReservationRepository reservationRepository;

    public HousekeepingTaskService(HousekeepingTaskRepository taskRepository,
                                   RoomRepository roomRepository,
                                   ReservationRepository reservationRepository) {
        this.taskRepository = taskRepository;
        this.roomRepository = roomRepository;
        this.reservationRepository = reservationRepository;
    }

    public List<HousekeepingTaskResponse> findAll(TaskStatus status, LocalDate date) {
        List<HousekeepingTask> tasks = taskRepository.findAllDetailed().stream()
                .filter(t -> status == null || t.getTaskStatus() == status)
                .filter(t -> date == null || date.equals(t.getTaskDate()))
                .toList();
        return tasks.stream().map(this::toResponse).toList();
    }

    public HousekeepingTaskResponse findById(Long id) {
        return toResponse(getEntity(id));
    }

    @Transactional
    public HousekeepingTaskResponse create(HousekeepingTaskRequest request) {
        HousekeepingTask task = new HousekeepingTask();
        apply(task, request);
        return toResponse(taskRepository.save(task));
    }

    @Transactional
    public HousekeepingTaskResponse update(Long id, HousekeepingTaskRequest request) {
        HousekeepingTask task = getEntity(id);
        apply(task, request);
        HousekeepingTask saved = taskRepository.save(task);
        if (saved.getTaskStatus() == TaskStatus.COMPLETED) {
            markRoomReadyIfNoOpenTasks(saved);
        }
        return toResponse(saved);
    }

    /** Pending -> In progress. */
    @Transactional
    public HousekeepingTaskResponse start(Long id) {
        HousekeepingTask task = getEntity(id);
        if (task.getTaskStatus() == TaskStatus.COMPLETED) {
            throw BusinessException.conflict("This task is already completed");
        }
        task.setTaskStatus(TaskStatus.IN_PROGRESS);
        return toResponse(taskRepository.save(task));
    }

    /**
     * Completing a task marks the room as AVAILABLE (ready) once no other
     * open task exists for that room. Out-of-service rooms stay out of
     * service.
     */
    @Transactional
    public HousekeepingTaskResponse complete(Long id) {
        HousekeepingTask task = getEntity(id);
        if (task.getTaskStatus() == TaskStatus.COMPLETED) {
            return toResponse(task);
        }
        task.setTaskStatus(TaskStatus.COMPLETED);
        HousekeepingTask saved = taskRepository.save(task);
        markRoomReadyIfNoOpenTasks(saved);
        return toResponse(saved);
    }

    /** Tasks have no dependent records, so they can be removed. */
    @Transactional
    public void delete(Long id) {
        taskRepository.delete(getEntity(id));
    }

    private void markRoomReadyIfNoOpenTasks(HousekeepingTask task) {
        Long roomId = task.getRoom().getRoomId();
        boolean otherOpen = taskRepository.existsByRoomRoomIdAndTaskStatusAndTaskIdNot(
                roomId, TaskStatus.PENDING, task.getTaskId())
                || taskRepository.existsByRoomRoomIdAndTaskStatusAndTaskIdNot(
                roomId, TaskStatus.IN_PROGRESS, task.getTaskId());
        if (otherOpen) {
            return;
        }
        Room room = task.getRoom();
        if (room.getRoomStatus() == RoomStatus.OUT_OF_SERVICE) {
            return;
        }
        room.setRoomStatus(RoomStatus.AVAILABLE);
        roomRepository.save(room);
    }

    private HousekeepingTask getEntity(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Housekeeping task", id));
    }

    private void apply(HousekeepingTask task, HousekeepingTaskRequest request) {
        Room room = roomRepository.findById(request.roomId())
                .orElseThrow(() -> ResourceNotFoundException.of("Room", request.roomId()));
        task.setRoom(room);

        if (request.reservationId() != null) {
            Reservation reservation = reservationRepository.findById(request.reservationId())
                    .orElseThrow(() -> ResourceNotFoundException.of("Reservation", request.reservationId()));
            task.setReservation(reservation);
        } else {
            task.setReservation(null);
        }

        task.setTaskDate(request.taskDate() == null ? LocalDate.now() : request.taskDate());
        task.setTaskType(request.taskType());
        task.setAssignedTo(request.assignedTo());
        task.setRemarks(request.remarks());
        if (request.taskStatus() != null) {
            task.setTaskStatus(request.taskStatus());
        } else if (task.getTaskStatus() == null) {
            task.setTaskStatus(TaskStatus.PENDING);
        }
    }

    private HousekeepingTaskResponse toResponse(HousekeepingTask task) {
        Room room = task.getRoom();
        Reservation reservation = task.getReservation();
        return new HousekeepingTaskResponse(
                task.getTaskId(),
                room.getRoomId(),
                room.getRoomNumber(),
                room.getFloor(),
                reservation == null ? null : reservation.getReservationId(),
                reservation == null ? null : reservation.getReservationNumber(),
                task.getTaskDate(),
                task.getTaskType(),
                task.getAssignedTo(),
                task.getTaskStatus(),
                task.getRemarks(),
                task.getCreatedAt() == null ? LocalDateTime.now() : task.getCreatedAt());
    }
}
