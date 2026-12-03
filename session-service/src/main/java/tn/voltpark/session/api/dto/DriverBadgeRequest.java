package tn.voltpark.session.api.dto;

import jakarta.validation.constraints.NotNull;

public record DriverBadgeRequest(
        @NotNull(message = "Le statut du badge est obligatoire")
        Boolean active
) {}
