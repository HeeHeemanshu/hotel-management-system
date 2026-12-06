package com.hotel.hms.dto;

import com.hotel.hms.domain.TaskStatus;
import com.hotel.hms.domain.TaskType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record HousekeepingTaskRequest(

        @NotNull(message = "Room is required")
        Long roomId,

        Long reservationId,

        @NotNull(message = "Task date is required")
        LocalDate taskDate,

        @NotNull(message = "Task type is required")
        TaskType taskType,

        @Size(max = 120, message = "Assigned to must be at most 120 characters")
        String assignedTo,

        TaskStatus taskStatus,

        @Size(max = 255, message = "Remarks must be at most 255 characters")
        String remarks
) {
}
