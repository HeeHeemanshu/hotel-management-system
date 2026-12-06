package com.hotel.hms.dto;

public record GuestResponse(
        Long guestId,
        String guestCode,
        String fullName,
        String phone,
        String email,
        String address,
        String identityType,
        String identityReference,
        long reservationCount
) {
}
