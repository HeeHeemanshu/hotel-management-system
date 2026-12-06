package com.hotel.hms.service;

import com.hotel.hms.domain.RoomType;
import com.hotel.hms.dto.RoomTypeRequest;
import com.hotel.hms.dto.RoomTypeResponse;
import com.hotel.hms.exception.BusinessException;
import com.hotel.hms.exception.ResourceNotFoundException;
import com.hotel.hms.repository.RoomRepository;
import com.hotel.hms.repository.RoomTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class RoomTypeService {

    private final RoomTypeRepository roomTypeRepository;
    private final RoomRepository roomRepository;

    public RoomTypeService(RoomTypeRepository roomTypeRepository, RoomRepository roomRepository) {
        this.roomTypeRepository = roomTypeRepository;
        this.roomRepository = roomRepository;
    }

    public List<RoomTypeResponse> findAll(String search) {
        List<RoomType> types = (search == null || search.isBlank())
                ? roomTypeRepository.findAllByOrderByTypeNameAsc()
                : roomTypeRepository.findAllByOrderByTypeNameAsc().stream()
                    .filter(t -> t.getTypeName().toLowerCase().contains(search.toLowerCase()))
                    .toList();
        return types.stream().map(this::toResponse).toList();
    }

    public RoomTypeResponse findById(Long id) {
        return toResponse(getEntity(id));
    }

    @Transactional
    public RoomTypeResponse create(RoomTypeRequest request) {
        if (roomTypeRepository.existsByTypeNameIgnoreCase(request.typeName().trim())) {
            throw BusinessException.conflict("A room type named '" + request.typeName().trim() + "' already exists");
        }
        RoomType entity = new RoomType();
        apply(entity, request);
        return toResponse(roomTypeRepository.save(entity));
    }

    @Transactional
    public RoomTypeResponse update(Long id, RoomTypeRequest request) {
        RoomType entity = getEntity(id);
        roomTypeRepository.findByTypeNameIgnoreCase(request.typeName().trim())
                .filter(other -> !other.getRoomTypeId().equals(id))
                .ifPresent(other -> {
                    throw BusinessException.conflict(
                            "A room type named '" + request.typeName().trim() + "' already exists");
                });
        apply(entity, request);
        return toResponse(roomTypeRepository.save(entity));
    }

    /**
     * A room type can only be deleted when no room references it
     * (otherwise the rooms would be orphaned).
     */
    @Transactional
    public void delete(Long id) {
        RoomType entity = getEntity(id);
        long rooms = roomRepository.countByRoomTypeRoomTypeId(id);
        if (rooms > 0) {
            throw BusinessException.conflict(
                    "Cannot delete room type '" + entity.getTypeName() + "' because " + rooms
                            + " room(s) still use it. Reassign or deactivate those rooms first.");
        }
        roomTypeRepository.delete(entity);
    }

    private RoomType getEntity(Long id) {
        return roomTypeRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Room type", id));
    }

    private void apply(RoomType entity, RoomTypeRequest request) {
        entity.setTypeName(request.typeName().trim());
        entity.setDescription(request.description());
        entity.setBaseRate(request.baseRate());
        entity.setMaxOccupancy(request.maxOccupancy());
    }

    private RoomTypeResponse toResponse(RoomType entity) {
        return new RoomTypeResponse(
                entity.getRoomTypeId(),
                entity.getTypeName(),
                entity.getDescription(),
                entity.getBaseRate(),
                entity.getMaxOccupancy(),
                roomRepository.countByRoomTypeRoomTypeId(entity.getRoomTypeId()));
    }
}
