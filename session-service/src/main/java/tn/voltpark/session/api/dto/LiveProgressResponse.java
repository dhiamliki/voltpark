package tn.voltpark.session.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import tn.voltpark.energy.grpc.v1.SessionProgress;

import java.time.Instant;

/** Evenement "progress" du flux GET /api/v1/sessions/{id}/live. */
@Schema(name = "LiveProgress")
public record LiveProgressResponse(
        String sessionId,
        // premiere mesure de la session : timestamp - startedAt est la duree mesuree
        Instant startedAt,
        Instant timestamp,
        double powerKw,
        double energyKwh,
        int socPercent,
        // -1 si l'estimation est impossible
        int estimatedMinutesRemaining
) {
    public static LiveProgressResponse from(SessionProgress progress) {
        return new LiveProgressResponse(
                progress.getSessionId(),
                progress.hasStartedAt()
                        ? Instant.ofEpochSecond(progress.getStartedAt().getSeconds(), progress.getStartedAt().getNanos()) : null,
                Instant.ofEpochSecond(progress.getTimestamp().getSeconds(), progress.getTimestamp().getNanos()),
                progress.getPowerKw(),
                progress.getEnergyKwh(),
                progress.getSocPercent(),
                progress.getEstimatedMinutesRemaining());
    }
}
