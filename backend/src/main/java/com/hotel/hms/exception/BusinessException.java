package com.hotel.hms.exception;

import org.springframework.http.HttpStatus;

/**
 * Thrown when a business rule rejects the request.
 * 409 Conflict for state/overlap/duplicate problems, 400 for invalid input.
 */
public class BusinessException extends RuntimeException {

    private final HttpStatus status;

    public BusinessException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public static BusinessException conflict(String message) {
        return new BusinessException(message, HttpStatus.CONFLICT);
    }

    public static BusinessException badRequest(String message) {
        return new BusinessException(message, HttpStatus.BAD_REQUEST);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
