package tn.voltpark.session.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import tn.voltpark.session.domain.model.Charger;

/** Modification partielle : un champ absent (null) n'est pas modifie. */
public record ChargerUpdateRequest(
        @Positive(message = "La puissance maximale doit être strictement positive")
        @DecimalMax(value = "1000.0", message = "La puissance maximale ne peut pas depasser 1000 kW")
        Double maxPowerKw,

        @Size(min = 1, max = 20, message = "Le connecteur fait entre 1 et 20 caracteres")
        String connectorType,

        Availability status
) {
    /** Les autres statuts (OCCUPIED, CHARGING, FAULTED) sont geres par les sessions et les bornes. */
    public enum Availability {
        AVAILABLE,
        OUT_OF_SERVICE;

        public Charger.ChargerStatus toChargerStatus() {
            return this == AVAILABLE ? Charger.ChargerStatus.AVAILABLE : Charger.ChargerStatus.UNAVAILABLE;
        }
    }
}
