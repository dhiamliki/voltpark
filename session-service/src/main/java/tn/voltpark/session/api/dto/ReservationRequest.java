package tn.voltpark.session.api.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.Instant;

public record ReservationRequest(
        @NotNull(message = "L'ID du conducteur est obligatoire")
        @Positive(message = "L'ID du conducteur doit être positif")
        Long driverId,

        @NotBlank(message = "L'ID de la borne est obligatoire")
        String chargerId,

        @NotNull(message = "L'heure de début est obligatoire")
        @FutureOrPresent(message = "L'heure de début ne peut pas être dans le passé")
        Instant startTime,

        @NotNull(message = "L'heure de fin est obligatoire")
        @Future(message = "L'heure de fin doit être dans le futur")
        Instant endTime
) {}
