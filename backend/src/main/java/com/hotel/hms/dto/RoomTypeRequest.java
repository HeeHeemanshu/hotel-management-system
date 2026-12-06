package com.hotel.hms.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record RoomTypeRequest(

        @NotBlank(message = "Type name is required")
        @Size(min = 3, max = 80, message = "Type name must be 3-80 characters")
        String typeName,

        @Size(max = 255, message = "Description must be at most 255 characters")
        String description,

        @NotNull(message = "Base rate is required")
        @DecimalMin(value = "0.0", message = "Base rate cannot be negative")
        @Digits(integer = 8, fraction = 2, message = "Base rate must have at most 2 decimals")
        BigDecimal baseRate,

        @NotNull(message = "Max occupancy is required")
        @Min(value = 1, message = "Max occupancy must be at least 1")
        @Max(value = 20, message = "Max occupancy cannot exceed 20")
        Integer maxOccupancy
) {
}
