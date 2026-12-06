package com.hotel.hms.dto;

import com.hotel.hms.domain.RoomStatus;

import java.math.BigDecimal;

public record RoomResponse(
        Long roomId,
        String roomNumber,
        Integer floor,
        Long roomTypeId,
        String roomTypeName,
        BigDecimal baseRate,
        Integer maxOccupancy,
        RoomStatus roomStatus,
        Boolean active
) {
}
