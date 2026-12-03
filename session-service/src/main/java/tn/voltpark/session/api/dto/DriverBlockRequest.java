package tn.voltpark.session.api.dto;

import jakarta.validation.constraints.NotNull;

public record DriverBlockRequest(
        @NotNull(message = "Le statut de blocage est obligatoire")
        Boolean blocked
) {}
