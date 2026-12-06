package com.hotel.hms.dto;

import java.util.List;

public record DashboardSummary(
        long totalRooms,
        long activeRooms,
        long occupiedRooms,
        long availableRooms,
        long cleaningRooms,
        long outOfServiceRooms,
        double occupancyRate,
        long todayCheckIns,
        long todayCheckOuts,
        long pendingTasks,
        long inProgressTasks,
        long completedTasksToday,
        List<ReservationResponse> arrivals,
        List<ReservationResponse> departures
) {
}
