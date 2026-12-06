package com.hotel.hms.dto;

import com.hotel.hms.domain.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record ReservationResponse(
        Long reservationId,
        String reservationNumber,
        Long guestId,
        String guestCode,
        String guestName,
        String guestPhone,
        Long roomId,
        String roomNumber,
        Long roomTypeId,
        String roomTypeName,
        LocalDate checkInDate,
        LocalDate checkOutDate,
        long nights,
        Integer guestCount,
        BookingStatus bookingStatus,
        BigDecimal totalAmount,
        LocalDateTime createdAt
) {
}
