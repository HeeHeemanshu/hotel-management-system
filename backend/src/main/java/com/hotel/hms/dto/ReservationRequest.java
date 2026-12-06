package com.hotel.hms.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record ReservationRequest(

        @NotNull(message = "Guest is required")
        Long guestId,

        @NotNull(message = "Room is required")
        Long roomId,

        @NotNull(message = "Check-in date is required")
        LocalDate checkInDate,

        @NotNull(message = "Check-out date is required")
        LocalDate checkOutDate,

        @NotNull(message = "Guest count is required")
        @Min(value = 1, message = "Guest count must be at least 1")
        @Max(value = 20, message = "Guest count cannot exceed 20")
        Integer guestCount
) {
}
