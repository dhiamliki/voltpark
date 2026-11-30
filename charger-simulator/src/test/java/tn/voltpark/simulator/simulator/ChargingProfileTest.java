package tn.voltpark.simulator.simulator;

import org.junit.jupiter.api.Test;
import tn.voltpark.energy.grpc.v1.MeterValue;

import java.time.Instant;
import java.util.Random;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/** La puissance simulee respecte la puissance max de la borne ; l'energie est integree a partir d'elle. */
class ChargingProfileTest {

    private static final int TIME_FACTOR = 60;

    @Test
    void powerStaysBetween40And95PercentOfTheChargerAndNeverAboveIt() {
        for (double max : new double[]{7, 22, 50, 150}) {
            for (long seed = 0; seed < 50; seed++) {
                ChargingProfile profile = new ChargingProfile("s", "CP-1", max, TIME_FACTOR, new Random(seed));
                assertThat(profile.targetKw()).isBetween(0.40 * max, 0.95 * max);
                for (int i = 0; i < 200; i++) {
                    assertThat(profile.next(Instant.now()).getPowerKw()).isLessThanOrEqualTo(max).isPositive();
                }
            }
        }
    }

    @Test
    void energyIsIntegratedFromPowerWithTheTimeFactor() {
        ChargingProfile profile = new ChargingProfile("s", "CP-175677-1", 7.0, TIME_FACTOR, new Random(3));
        double energy = 0;
        for (int i = 0; i < 100; i++) {
            MeterValue value = profile.next(Instant.now());
            // une seconde reelle = 60 s de charge : kWh = kW x 60 / 3600
            energy += value.getPowerKw() * TIME_FACTOR / 3600.0;
            assertThat(value.getEnergyKwh()).isCloseTo(energy, within(0.01));
        }
        // 100 minutes de charge a 7 kW au plus : au plus 11,7 kWh
        assertThat(energy).isLessThanOrEqualTo(7.0 * 100 / 60);
    }

    @Test
    void powerTapersAboveEightyPercent() {
        ChargingProfile profile = new ChargingProfile("s", "CP-1", 150.0, TIME_FACTOR, new Random(1));
        MeterValue last = null;
        for (int i = 0; i < 200; i++) {
            last = profile.next(Instant.now());
        }
        assertThat(last.getSocPercent()).isGreaterThanOrEqualTo(80);
        assertThat(last.getPowerKw()).isLessThan(profile.targetKw() * 0.5);
    }

    @Test
    void unknownChargerPowerFallsBackTo22Kw() {
        ChargingProfile profile = new ChargingProfile("s", "CP-1", null, TIME_FACTOR, new Random(0));
        assertThat(profile.chargerMaxKw()).isEqualTo(ChargingProfile.DEFAULT_CHARGER_MAX_KW);
    }
}
