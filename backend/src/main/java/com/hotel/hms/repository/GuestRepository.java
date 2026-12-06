package com.hotel.hms.repository;

import com.hotel.hms.domain.Guest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface GuestRepository extends JpaRepository<Guest, Long> {

    Optional<Guest> findByGuestCode(String guestCode);

    boolean existsByGuestCode(String guestCode);

    List<Guest> findAllByOrderByFullNameAsc();

    @Query("""
            select g from Guest g
            where lower(g.fullName) like lower(concat('%', :term, '%'))
               or lower(g.guestCode) like lower(concat('%', :term, '%'))
               or g.phone like concat('%', :term, '%')
               or lower(coalesce(g.email, '')) like lower(concat('%', :term, '%'))
            order by g.fullName
            """)
    List<Guest> search(@Param("term") String term);
}
