package com.hotel.hms.dto;

import com.hotel.hms.domain.RoomStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RoomRequest(

        @NotBlank(message = "Room number is required")
        @Size(max = 10, message = "Room number must be at most 10 characters")
        @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Room number may only contain letters, digits and dashes")
        String roomNumber,

        @NotNull(message = "Floor is required")
        @Min(value = -5, message = "Floor must be -5 or higher")
        @Max(value = 200, message = "Floor must be 200 or lower")
        Integer floor,

        @NotNull(message = "Room type is required")
        Long roomTypeId,

        RoomStatus roomStatus,

        Boolean active
) {
}
