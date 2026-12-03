package tn.voltpark.session.domain.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.voltpark.session.api.dto.DriverRequest;
import tn.voltpark.session.api.dto.DriverResponse;
import tn.voltpark.session.api.error.DriverAccessDeniedException;
import tn.voltpark.session.api.error.ResourceConflictException;
import tn.voltpark.session.api.error.ResourceNotFoundException;
import tn.voltpark.session.client.soap.ChargerSoapClient;
import tn.voltpark.session.domain.model.DriverBadgeReference;
import tn.voltpark.session.domain.model.Driver;
import tn.voltpark.session.repository.DriverBadgeReferenceRepository;
import tn.voltpark.session.repository.DriverRepository;

import java.util.List;
import java.util.Locale;

@Service
public class DriverService {

    private final DriverRepository driverRepository;
    private final DriverBadgeReferenceRepository badgeReferenceRepository;
    private final ChargerSoapClient chargerSoapClient;

    public DriverService(DriverRepository driverRepository, DriverBadgeReferenceRepository badgeReferenceRepository,
                         ChargerSoapClient chargerSoapClient) {
        this.driverRepository = driverRepository;
        this.badgeReferenceRepository = badgeReferenceRepository;
        this.chargerSoapClient = chargerSoapClient;
    }

    /**
     * Cree un conducteur avec un badge genere, et l'enregistre aupres des bornes (SOAP RegisterBadge) :
     * elles n'acceptent que les badges connus. Passerelle injoignable : 502, rien n'est enregistre.
     */
    @Transactional
    public DriverResponse createDriver(DriverRequest request) {
        if (driverRepository.existsByEmail(request.email())) {
            throw new ResourceConflictException("Un conducteur avec cet email existe déjà: " + request.email());
        }
        Driver driver = new Driver(request.name(), request.email(), generateBadgeId(), request.phoneNumber());
        Driver saved = driverRepository.saveAndFlush(driver);
        chargerSoapClient.registerBadge(saved.getBadgeId(), "driver-" + saved.getId());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public DriverResponse getDriver(Long id) {
        Driver driver = driverRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conducteur", id));
        return toResponse(driver);
    }

    @Transactional
    public DriverResponse updateDriver(Long id, DriverRequest request) {
        Driver driver = driverRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conducteur", id));
        if (!driver.getEmail().equals(request.email()) && driverRepository.existsByEmail(request.email())) {
            throw new ResourceConflictException("Un conducteur avec cet email existe déjà: " + request.email());
        }
        if (request.badgeId() != null && !request.badgeId().isBlank()
                && !driver.getBadgeId().equals(request.badgeId())
                && driverRepository.existsByBadgeId(request.badgeId())) {
            throw new ResourceConflictException("Ce badge RFID est déjà utilisé: " + request.badgeId());
        }
        driver.setName(request.name());
        driver.setEmail(request.email());
        if (request.badgeId() != null && !request.badgeId().isBlank()) {
            driver.setBadgeId(request.badgeId());
        }
        driver.setPhoneNumber(request.phoneNumber());
        return toResponse(driver);
    }

    @Transactional
    public DriverResponse setBlocked(Long id, boolean blocked) {
        Driver driver = findEntityById(id);
        driver.setBlocked(blocked);
        return toResponse(driver);
    }

    @Transactional
    public DriverResponse setBadgeActive(Long id, boolean active) {
        Driver driver = findEntityById(id);
        driver.setBadgeActive(active);
        return toResponse(driver);
    }

    public static void requireChargingAccess(Driver driver) {
        if (driver.isBlocked()) {
            throw new DriverAccessDeniedException(DriverAccessDeniedException.DRIVER_BLOCKED, "Ce conducteur est bloqué");
        }
        if (!driver.isBadgeActive()) {
            throw new DriverAccessDeniedException(DriverAccessDeniedException.BADGE_DISABLED,
                    "Le badge RFID de ce conducteur est désactivé");
        }
    }

    @Transactional(readOnly = true)
    public List<DriverResponse> getAllDrivers() {
        return driverRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public Driver findEntityById(Long id) {
        return driverRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conducteur", id));
    }

    private DriverResponse toResponse(Driver d) {
        return new DriverResponse(
                d.getId(), d.getName(), d.getEmail(), d.getBadgeId(), d.getPhoneNumber(),
                d.isBlocked(), d.isBadgeActive(), d.getCreatedAt());
    }

    private String generateBadgeId() {
        while (true) {
            long number = badgeReferenceRepository.saveAndFlush(new DriverBadgeReference()).getId() - 1;
            String badgeId = "TAG-" + String.format(Locale.ROOT, "%03d", number);
            if (!driverRepository.existsByBadgeId(badgeId)) {
                return badgeId;
            }
        }
    }
}
