package com.hotel.hms.dto;

import java.math.BigDecimal;

public record RoomTypeResponse(
        Long roomTypeId,
        String typeName,
        String description,
        BigDecimal baseRate,
        Integer maxOccupancy,
        long roomCount
) {
}
