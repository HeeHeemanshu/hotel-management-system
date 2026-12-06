package com.hotel.hms.repository;

import com.hotel.hms.domain.RoomType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {

    Optional<RoomType> findByTypeNameIgnoreCase(String typeName);

    boolean existsByTypeNameIgnoreCase(String typeName);

    List<RoomType> findAllByOrderByTypeNameAsc();
}
