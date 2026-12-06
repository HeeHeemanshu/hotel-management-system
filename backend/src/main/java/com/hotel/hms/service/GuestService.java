package com.hotel.hms.service;

import com.hotel.hms.domain.Guest;
import com.hotel.hms.dto.GuestRequest;
import com.hotel.hms.dto.GuestResponse;
import com.hotel.hms.exception.BusinessException;
import com.hotel.hms.exception.ResourceNotFoundException;
import com.hotel.hms.repository.GuestRepository;
import com.hotel.hms.repository.ReservationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class GuestService {

    private final GuestRepository guestRepository;
    private final ReservationRepository reservationRepository;

    public GuestService(GuestRepository guestRepository, ReservationRepository reservationRepository) {
        this.guestRepository = guestRepository;
        this.reservationRepository = reservationRepository;
    }

    public List<GuestResponse> findAll(String search) {
        List<Guest> guests = (search == null || search.isBlank())
                ? guestRepository.findAllByOrderByFullNameAsc()
                : guestRepository.search(search.trim());
        return guests.stream().map(this::toResponse).toList();
    }

    public GuestResponse findById(Long id) {
        return toResponse(getEntity(id));
    }

    @Transactional
    public GuestResponse create(GuestRequest request) {
        Guest guest = new Guest();
        guest.setGuestCode(generateGuestCode());
        apply(guest, request);
        return toResponse(guestRepository.save(guest));
    }

    @Transactional
    public GuestResponse update(Long id, GuestRequest request) {
        Guest guest = getEntity(id);
        apply(guest, request);
        return toResponse(guestRepository.save(guest));
    }

    /**
     * Guests referenced by reservations are never physically deleted,
     * because the reservation history must stay intact.
     */
    @Transactional
    public void delete(Long id) {
        Guest guest = getEntity(id);
        if (reservationRepository.existsByGuestGuestId(id)) {
            throw BusinessException.conflict(
                    "Guest " + guest.getGuestCode() + " has reservations and cannot be deleted. "
                            + "Cancel or close those reservations first.");
        }
        guestRepository.delete(guest);
    }

    private Guest getEntity(Long id) {
        return guestRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Guest", id));
    }

    private void apply(Guest guest, GuestRequest request) {
        guest.setFullName(request.fullName().trim());
        guest.setPhone(request.phone().trim());
        guest.setEmail(blankToNull(request.email()));
        guest.setAddress(blankToNull(request.address()));
        guest.setIdentityType(blankToNull(request.identityType()));
        guest.setIdentityReference(blankToNull(request.identityReference()));
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    /** Guest codes look like G-00042 and are unique. */
    private String generateGuestCode() {
        for (int i = 1; i <= 99999; i++) {
            String candidate = String.format("G-%05d", i);
            if (!guestRepository.existsByGuestCode(candidate)) {
                return candidate;
            }
        }
        throw BusinessException.conflict("Unable to generate a unique guest code");
    }

    private GuestResponse toResponse(Guest guest) {
        return new GuestResponse(
                guest.getGuestId(),
                guest.getGuestCode(),
                guest.getFullName(),
                guest.getPhone(),
                guest.getEmail(),
                guest.getAddress(),
                guest.getIdentityType(),
                guest.getIdentityReference(),
                reservationRepository.countByGuestGuestId(guest.getGuestId()));
    }
}
