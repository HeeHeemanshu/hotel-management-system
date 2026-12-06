package com.hotel.hms.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record GuestRequest(

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 120, message = "Full name must be 2-120 characters")
        String fullName,

        @NotBlank(message = "Phone is required")
        @Pattern(regexp = "^[0-9+()\\- ]{7,20}$", message = "Phone must be 7-20 digits and may contain + ( ) - and spaces")
        String phone,

        @Email(message = "Email must be a valid address")
        @Size(max = 120, message = "Email must be at most 120 characters")
        String email,

        @Size(max = 255, message = "Address must be at most 255 characters")
        String address,

        @Size(max = 40, message = "Identity type must be at most 40 characters")
        String identityType,

        @Size(max = 60, message = "Identity reference must be at most 60 characters")
        String identityReference
) {
}
