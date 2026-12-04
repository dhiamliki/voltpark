package tn.voltpark.simulator.simulator;

import com.google.protobuf.Timestamp;
import tn.voltpark.energy.grpc.v1.MeterValue;

import java.time.Duration;
import java.time.Instant;
import java.util.Random;

/**
 * Genere des mesures realistes pour une session sur une borne de puissance maximale donnee :
 * la puissance de la session est tiree entre 40 % et 95 % de ce maximum, reduite au-dessus de
 * 80 % de charge, et ne depasse jamais la puissance de la borne. L'energie est integree a partir
 * de cette puissance ; le soc augmente en consequence.
 */
class ChargingProfile {

    private static final double BATTERY_CAPACITY_KWH = 60.0;
    /** Borne dont la puissance n'est pas connue (appel sans maxPowerKw) : une borne AC de 22 kW. */
    static final double DEFAULT_CHARGER_MAX_KW = 22.0;
    static final double MIN_SHARE = 0.40;
    static final double MAX_SHARE = 0.95;

    private final String sessionId;
    private final String chargerId;
    private final int timeFactor;
    private final Random random;
    private final double chargerMaxKw;
    private final double targetKw;

    private Instant lastReadingAt;
    private double energyKwh;
    private double soc;

    ChargingProfile(String sessionId, String chargerId, Double chargerMaxKw, int timeFactor, Random random) {
        this.sessionId = sessionId;
        this.chargerId = chargerId;
        this.timeFactor = timeFactor;
        this.random = random;
        this.chargerMaxKw = chargerMaxKw != null && chargerMaxKw > 0 ? chargerMaxKw : DEFAULT_CHARGER_MAX_KW;
        this.targetKw = this.chargerMaxKw * (MIN_SHARE + random.nextDouble() * (MAX_SHARE - MIN_SHARE));
        this.soc = 15 + random.nextInt(30);
    }

    double chargerMaxKw() {
        return chargerMaxKw;
    }

    double targetKw() {
        return targetKw;
    }

    /**
     * Mesure a l'instant donne : l'energie ajoutee est la puissance pendant le temps reellement ecoule
     * depuis la mesure precedente (x timeFactor). La premiere mesure ouvre le compteur a 0 kWh :
     * energie = puissance moyenne x duree entre la premiere et la derniere mesure.
     */
    MeterValue next(Instant now) {
        double taper = soc < 80 ? 1.0 : Math.max(0.2, (100 - soc) / 20.0);
        double powerKw = Math.min(chargerMaxKw, targetKw * taper * (0.97 + random.nextDouble() * 0.06));

        double realSeconds = lastReadingAt == null ? 0 : Math.max(0, Duration.between(lastReadingAt, now).toMillis() / 1000.0);
        lastReadingAt = now;
        double addedKwh = powerKw * realSeconds * timeFactor / 3600.0;
        energyKwh += addedKwh;
        soc = Math.min(100.0, soc + addedKwh / BATTERY_CAPACITY_KWH * 100);

        return MeterValue.newBuilder()
                .setSessionId(sessionId)
                .setChargerId(chargerId)
                .setTimestamp(Timestamp.newBuilder()
                        .setSeconds(now.getEpochSecond())
                        .setNanos(now.getNano()))
                .setPowerKw(round(powerKw))
                .setEnergyKwh(round(energyKwh))
                .setSocPercent((int) soc)
                .build();
    }

    private static double round(double value) {
        return Math.round(value * 1000) / 1000.0;
    }
}
