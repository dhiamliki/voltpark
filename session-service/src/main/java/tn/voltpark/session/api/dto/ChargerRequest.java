package tn.voltpark.session.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import tn.voltpark.session.domain.model.Charger;

public record ChargerRequest(
        @NotBlank(message = "L'identifiant de la borne est obligatoire (ex: CP-460375-1)")
        @Size(max = 50, message = "L'identifiant de la borne fait au plus 50 caracteres")
        String id,

        @NotNull(message = "L'ID de la station est obligatoire")
        @Positive(message = "L'ID de la station doit être positif")
        Long stationId,

        Charger.ChargerType chargerType,

        @Positive(message = "La puissance maximale doit être strictement positive")
        @DecimalMax(value = "1000.0", message = "La puissance maximale ne peut pas depasser 1000 kW")
        Double maxPowerKw,

        @Size(min = 1, max = 20, message = "Le connecteur fait entre 1 et 20 caracteres")
        String connectorType
) {}
