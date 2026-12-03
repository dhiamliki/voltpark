package tn.voltpark.session.domain.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.voltpark.session.api.dto.ChargerRequest;
import tn.voltpark.session.api.dto.ChargerResponse;
import tn.voltpark.session.api.dto.ChargerUpdateRequest;
import tn.voltpark.session.api.dto.StationRequest;
import tn.voltpark.session.api.dto.StationResponse;
import tn.voltpark.session.api.dto.StationUpdateRequest;
import tn.voltpark.session.api.error.ResourceConflictException;
import tn.voltpark.session.api.error.ResourceInUseException;
import tn.voltpark.session.api.error.ResourceNotFoundException;
import tn.voltpark.session.client.soap.ChargerSoapClient;
import tn.voltpark.session.domain.model.Charger;
import tn.voltpark.session.domain.model.Station;
import tn.voltpark.session.repository.ChargerRepository;
import tn.voltpark.session.repository.StationRepository;

import java.util.List;
import java.util.function.Consumer;

@Service
public class StationService {

    private final StationRepository stationRepository;
    private final ChargerRepository chargerRepository;
    private final UsageService usageService;
    private final ChargerSoapClient chargerSoapClient;

    public StationService(StationRepository stationRepository, ChargerRepository chargerRepository,
                          UsageService usageService, ChargerSoapClient chargerSoapClient) {
        this.stationRepository = stationRepository;
        this.chargerRepository = chargerRepository;
        this.usageService = usageService;
        this.chargerSoapClient = chargerSoapClient;
    }

    @Transactional
    public StationResponse createStation(StationRequest request) {
        Station station = new Station(
                request.name(),
                request.address(),
                request.latitude(),
                request.longitude(),
                request.pricePerKwh(),
                request.peakPricePerKwh(),
                request.offPeakPricePerKwh(),
                request.idleFeePerMinute()
        );
        station.setCity(request.city());
        Station saved = stationRepository.save(station);
        return toStationResponse(saved);
    }

    @Transactional(readOnly = true)
    public StationResponse getStation(Long id) {
        return toStationResponse(findStationEntity(id));
    }

    @Transactional
    public StationResponse updateStation(Long id, StationUpdateRequest request) {
        Station station = findStationEntity(id);
        setIfPresent(request.name(), station::setName);
        setIfPresent(request.address(), station::setAddress);
        setIfPresent(request.city(), station::setCity);
        setIfPresent(request.latitude(), station::setLatitude);
        setIfPresent(request.longitude(), station::setLongitude);
        setIfPresent(request.pricePerKwh(), station::setPricePerKwh);
        setIfPresent(request.peakPricePerKwh(), station::setPeakPricePerKwh);
        setIfPresent(request.offPeakPricePerKwh(), station::setOffPeakPricePerKwh);
        setIfPresent(request.idleFeePerMinute(), station::setIdleFeePerMinute);
        return toStationResponse(station);
    }

    /** Suppression logique : les bornes supprimees et leurs factures gardent leur station. */
    @Transactional
    public void deleteStation(Long id) {
        Station station = findStationEntity(id);
        if (chargerRepository.existsByStationIdAndDeletedFalse(id)) {
            throw new ResourceInUseException("Cette station a encore des bornes : supprimez-les d'abord");
        }
        station.setDeleted(true);
    }

    @Transactional(readOnly = true)
    public List<StationResponse> getAllStations() {
        return stationRepository.findByDeletedFalse().stream().map(this::toStationResponse).toList();
    }

    /*
     * Creation, modification et suppression d'une borne : la passerelle SOAP est prevenue apres le flush
     * (contraintes verifiees) et avant le commit. Si elle est injoignable (502), la transaction est annulee.
     */

    @Transactional
    public ChargerResponse createCharger(ChargerRequest request) {
        if (chargerRepository.existsByIdAndDeletedFalse(request.id())) {
            throw new ResourceConflictException("Une borne avec cet identifiant existe déjà: " + request.id());
        }
        Station station = findStationEntity(request.stationId());

        Charger.ChargerType type = request.chargerType() != null ? request.chargerType() : Charger.ChargerType.SOAP;
        Charger charger = new Charger(request.id(), station, type, Charger.ChargerStatus.AVAILABLE, request.maxPowerKw());
        charger.setConnectorType(request.connectorType());
        // un identifiant supprime peut etre recree : la ligne existante est remplacee
        Charger saved = chargerRepository.saveAndFlush(charger);
        chargerSoapClient.registerCharger(saved.getId(), station.getId(), saved.getMaxPowerKw(), saved.getConnectorType(), true);
        return toChargerResponse(saved);
    }

    @Transactional
    public ChargerResponse updateCharger(String id, ChargerUpdateRequest request) {
        Charger charger = findChargerEntity(id);
        if (request.status() != null) {
            if (usageService.chargerIsInUse(id)) {
                throw new ResourceInUseException("La borne " + id + " a une session en cours : son statut ne peut pas changer");
            }
            charger.setStatus(request.status().toChargerStatus());
        }
        setIfPresent(request.maxPowerKw(), charger::setMaxPowerKw);
        setIfPresent(request.connectorType(), charger::setConnectorType);
        chargerRepository.flush();
        Boolean active = request.status() == null ? null : request.status() == ChargerUpdateRequest.Availability.AVAILABLE;
        chargerSoapClient.registerCharger(id, charger.getStation().getId(), request.maxPowerKw(), request.connectorType(), active);
        return toChargerResponse(charger);
    }

    /** Suppression logique : les sessions et factures de cette borne restent consultables. */
    @Transactional
    public void deleteCharger(String id) {
        Charger charger = findChargerEntity(id);
        if (usageService.chargerIsInUse(id)) {
            throw new ResourceInUseException("La borne " + id + " a une session en cours");
        }
        if (usageService.chargerHasUpcomingReservation(id)) {
            throw new ResourceInUseException("La borne " + id + " a une réservation à venir");
        }
        charger.setDeleted(true);
        charger.setStatus(Charger.ChargerStatus.UNAVAILABLE);
        chargerRepository.flush();
        chargerSoapClient.registerCharger(id, null, null, null, false);
    }

    @Transactional(readOnly = true)
    public ChargerResponse getCharger(String id) {
        return toChargerResponse(findChargerEntity(id));
    }

    @Transactional(readOnly = true)
    public List<ChargerResponse> getChargersByStation(Long stationId) {
        findStationEntity(stationId);
        return chargerRepository.findByStationIdAndDeletedFalse(stationId).stream().map(this::toChargerResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ChargerResponse> getAllChargers() {
        return chargerRepository.findByDeletedFalse().stream().map(this::toChargerResponse).toList();
    }

    @Transactional(readOnly = true)
    public Charger findChargerEntity(String id) {
        return chargerRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Borne", id));
    }

    private Station findStationEntity(Long id) {
        return stationRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Station", id));
    }

    private static <T> void setIfPresent(T value, Consumer<T> setter) {
        if (value != null) {
            setter.accept(value);
        }
    }

    private StationResponse toStationResponse(Station s) {
        List<ChargerResponse> chargers = s.getChargers() != null ?
                s.getChargers().stream().filter(c -> !c.isDeleted()).map(this::toChargerResponse).toList() : List.of();
        return new StationResponse(
                s.getId(), s.getCode(), s.getName(), s.getOperator(), s.getCorridor(), s.getAddress(), s.getCity(), s.getLatitude(), s.getLongitude(),
                s.getPricePerKwh(), s.getPeakPricePerKwh(), s.getOffPeakPricePerKwh(), s.getIdleFeePerMinute(),
                chargers
        );
    }

    private ChargerResponse toChargerResponse(Charger c) {
        return new ChargerResponse(
                c.getId(),
                c.getStation() != null ? c.getStation().getId() : null,
                c.getStation() != null ? c.getStation().getName() : null,
                c.getChargerType(),
                c.getStatus(),
                c.getMaxPowerKw(),
                c.getConnectorType()
        );
    }
}
