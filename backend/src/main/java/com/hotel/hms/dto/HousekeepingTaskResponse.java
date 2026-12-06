package com.hotel.hms.dto;

import com.hotel.hms.domain.TaskStatus;
import com.hotel.hms.domain.TaskType;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record HousekeepingTaskResponse(
        Long taskId,
        Long roomId,
        String roomNumber,
        Integer floor,
        Long reservationId,
        String reservationNumber,
        LocalDate taskDate,
        TaskType taskType,
        String assignedTo,
        TaskStatus taskStatus,
        String remarks,
        LocalDateTime createdAt
) {
}
