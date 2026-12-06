package com.hotel.hms.repository;

import com.hotel.hms.domain.BookingStatus;
import com.hotel.hms.domain.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    boolean existsByReservationNumber(String reservationNumber);

    boolean existsByGuestGuestId(Long guestId);

    long countByGuestGuestId(Long guestId);

    boolean existsByRoomRoomIdAndBookingStatusIn(Long roomId, List<BookingStatus> statuses);

    long countByBookingStatusAndCheckInDate(BookingStatus status, LocalDate date);

    long countByBookingStatus(BookingStatus status);

    @Query("""
            select r from Reservation r
            join fetch r.guest
            join fetch r.room rm
            join fetch rm.roomType
            order by r.checkInDate desc, r.reservationId desc
            """)
    List<Reservation> findAllDetailed();

    @Query("""
            select r from Reservation r
            join fetch r.guest
            join fetch r.room rm
            join fetch rm.roomType
            where r.reservationId = :id
            """)
    java.util.Optional<Reservation> findDetailedById(@Param("id") Long id);

    @Query("""
            select r from Reservation r
            join fetch r.guest
            join fetch r.room rm
            join fetch rm.roomType
            where lower(r.reservationNumber) like lower(concat('%', :term, '%'))
               or lower(r.guest.fullName) like lower(concat('%', :term, '%'))
               or lower(rm.roomNumber) like lower(concat('%', :term, '%'))
            order by r.checkInDate desc
            """)
    List<Reservation> search(@Param("term") String term);

    /**
     * Counts active reservations for a room that overlap [checkIn, checkOut).
     * excludeReservationId lets an update ignore the row being edited.
     */
    @Query("""
            select count(r) from Reservation r
            where r.room.roomId = :roomId
              and r.bookingStatus in (com.hotel.hms.domain.BookingStatus.CONFIRMED,
                                      com.hotel.hms.domain.BookingStatus.CHECKED_IN)
              and r.checkInDate < :checkOut
              and r.checkOutDate > :checkIn
              and (:excludeId is null or r.reservationId <> :excludeId)
            """)
    long countOverlapping(@Param("roomId") Long roomId,
                          @Param("checkIn") LocalDate checkIn,
                          @Param("checkOut") LocalDate checkOut,
                          @Param("excludeId") Long excludeId);

    @Query("""
            select r from Reservation r
            join fetch r.guest
            join fetch r.room rm
            where r.checkInDate = :date
              and r.bookingStatus = com.hotel.hms.domain.BookingStatus.CONFIRMED
            order by rm.roomNumber
            """)
    List<Reservation> findArrivalsOn(@Param("date") LocalDate date);

    @Query("""
            select r from Reservation r
            join fetch r.guest
            join fetch r.room rm
            where r.checkOutDate = :date
              and r.bookingStatus = com.hotel.hms.domain.BookingStatus.CHECKED_IN
            order by rm.roomNumber
            """)
    List<Reservation> findDeparturesOn(@Param("date") LocalDate date);

    long countByCheckInDateAndBookingStatus(LocalDate date, BookingStatus status);

    long countByCheckOutDateAndBookingStatus(LocalDate date, BookingStatus status);

    @Query("select count(r) from Reservation r where r.room.roomId = :roomId and r.bookingStatus = :status")
    long countByRoomAndStatus(@Param("roomId") Long roomId, @Param("status") BookingStatus status);
}
