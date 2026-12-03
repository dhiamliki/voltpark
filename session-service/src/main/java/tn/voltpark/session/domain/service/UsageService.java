package tn.voltpark.session.domain.service;

import org.springframework.stereotype.Component;
import tn.voltpark.session.domain.model.ChargingSession.SessionStatus;
import tn.voltpark.session.domain.model.Reservation.ReservationStatus;
import tn.voltpark.session.repository.ChargingSessionRepository;
import tn.voltpark.session.repository.ReservationRepository;

import java.time.Instant;
import java.util.List;

/** Sessions en cours et reservations a venir : ce qui empeche de supprimer un conducteur ou une borne. */
@Component
public class UsageService {

    private static final List<SessionStatus> OPEN_SESSIONS = List.of(SessionStatus.ACTIVE, SessionStatus.PENDING_START);
    private static final List<ReservationStatus> OPEN_RESERVATIONS =
            List.of(ReservationStatus.PENDING, ReservationStatus.CONFIRMED, ReservationStatus.ACTIVE);

    private final ChargingSessionRepository sessionRepository;
    private final ReservationRepository reservationRepository;

    public UsageService(ChargingSessionRepository sessionRepository, ReservationRepository reservationRepository) {
        this.sessionRepository = sessionRepository;
        this.reservationRepository = reservationRepository;
    }

    public boolean driverIsCharging(Long driverId) {
        return sessionRepository.existsByDriverIdAndStatusIn(driverId, OPEN_SESSIONS);
    }

    public boolean driverHasUpcomingReservation(Long driverId) {
        return reservationRepository.existsByDriverIdAndStatusInAndEndTimeAfter(driverId, OPEN_RESERVATIONS, Instant.now());
    }

    public boolean chargerIsInUse(String chargerId) {
        return sessionRepository.existsByChargerIdAndStatusIn(chargerId, OPEN_SESSIONS);
    }

    public boolean chargerHasUpcomingReservation(String chargerId) {
        return reservationRepository.existsByChargerIdAndStatusInAndEndTimeAfter(chargerId, OPEN_RESERVATIONS, Instant.now());
    }
}
