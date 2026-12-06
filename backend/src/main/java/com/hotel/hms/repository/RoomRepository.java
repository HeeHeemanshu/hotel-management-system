package com.hotel.hms.repository;

import com.hotel.hms.domain.Room;
import com.hotel.hms.domain.RoomStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {

    Optional<Room> findByRoomNumberIgnoreCase(String roomNumber);

    boolean existsByRoomNumberIgnoreCase(String roomNumber);

    boolean existsByRoomTypeRoomTypeId(Long roomTypeId);

    long countByRoomTypeRoomTypeId(Long roomTypeId);

    long countByRoomStatus(RoomStatus roomStatus);

    long countByActiveTrue();

    long countByActiveTrueAndRoomStatus(RoomStatus roomStatus);

    List<Room> findAllByOrderByRoomNumberAsc();

    List<Room> findByRoomStatusOrderByRoomNumberAsc(RoomStatus roomStatus);

    @Query("""
            select r from Room r
            join fetch r.roomType rt
            where r.roomStatus = :status
            order by r.roomNumber
            """)
    List<Room> findByStatusWithType(@Param("status") RoomStatus status);

    /**
     * Rooms that are usable and have no active (CONFIRMED / CHECKED_IN)
     * reservation overlapping the requested date range.
     * Overlap rule: existing.checkIn < requested.checkOut
     *           and existing.checkOut > requested.checkIn
     */
    @Query("""
            select r from Room r
            join fetch r.roomType rt
            where r.active = true
              and r.roomStatus <> com.hotel.hms.domain.RoomStatus.OUT_OF_SERVICE
              and not exists (
                  select 1 from Reservation res
                  where res.room = r
                    and res.bookingStatus in (com.hotel.hms.domain.BookingStatus.CONFIRMED,
                                              com.hotel.hms.domain.BookingStatus.CHECKED_IN)
                    and res.checkInDate < :to
                    and res.checkOutDate > :from
              )
            order by r.roomNumber
            """)
    List<Room> findAvailableBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
            select r from Room r
            join fetch r.roomType rt
            where r.active = true
              and r.roomStatus = com.hotel.hms.domain.RoomStatus.AVAILABLE
              and not exists (
                  select 1 from Reservation res
                  where res.room = r
                    and res.bookingStatus in (com.hotel.hms.domain.BookingStatus.CONFIRMED,
                                              com.hotel.hms.domain.BookingStatus.CHECKED_IN)
                    and res.checkInDate < :to
                    and res.checkOutDate > :from
              )
            order by r.roomNumber
            """)
    List<Room> findReadyAndAvailableBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
