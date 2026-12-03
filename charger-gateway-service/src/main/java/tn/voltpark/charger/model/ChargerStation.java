package tn.voltpark.charger.model;

import jakarta.persistence.*;
import tn.voltpark.charger.ws.ChargerStatus;

import java.time.Instant;

@Entity
@Table(name = "chargers")
public class ChargerStation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String chargerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChargerStatus status;

    private Integer currentTransactionId;

    private String currentIdTag;

    // session de charge (session-service) de la transaction en cours
    private String currentSessionId;

    private Integer connectorId;

    // puissance maximale de la borne (kW), transmise au simulateur
    private Double maxPowerKw;

    // station (session-service) et connecteur de la borne, null pour les bornes du fichier partage
    private String stationId;

    private String connectorType;

    private Instant updatedAt;

    public ChargerStation() {
    }

    public ChargerStation(String chargerId, ChargerStatus status) {
        this(chargerId, status, null);
    }

    public ChargerStation(String chargerId, ChargerStatus status, Double maxPowerKw) {
        this.chargerId = chargerId;
        this.status = status;
        this.maxPowerKw = maxPowerKw;
        this.connectorId = 1;
        this.updatedAt = Instant.now();
    }

    public Double getMaxPowerKw() {
        return maxPowerKw;
    }

    public void setMaxPowerKw(Double maxPowerKw) {
        this.maxPowerKw = maxPowerKw;
    }

    public String getStationId() {
        return stationId;
    }

    public void setStationId(String stationId) {
        this.stationId = stationId;
    }

    public String getConnectorType() {
        return connectorType;
    }

    public void setConnectorType(String connectorType) {
        this.connectorType = connectorType;
    }

    public Long getId() {
        return id;
    }

    public String getChargerId() {
        return chargerId;
    }

    public void setChargerId(String chargerId) {
        this.chargerId = chargerId;
    }

    public ChargerStatus getStatus() {
        return status;
    }

    public void setStatus(ChargerStatus status) {
        this.status = status;
    }

    public Integer getCurrentTransactionId() {
        return currentTransactionId;
    }

    public void setCurrentTransactionId(Integer currentTransactionId) {
        this.currentTransactionId = currentTransactionId;
    }

    public String getCurrentIdTag() {
        return currentIdTag;
    }

    public void setCurrentIdTag(String currentIdTag) {
        this.currentIdTag = currentIdTag;
    }

    public String getCurrentSessionId() {
        return currentSessionId;
    }

    public void setCurrentSessionId(String currentSessionId) {
        this.currentSessionId = currentSessionId;
    }

    public Integer getConnectorId() {
        return connectorId;
    }

    public void setConnectorId(Integer connectorId) {
        this.connectorId = connectorId;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
