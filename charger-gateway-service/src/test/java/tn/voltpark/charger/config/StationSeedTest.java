package tn.voltpark.charger.config;

import org.junit.jupiter.api.Test;
import tn.voltpark.charger.ws.ChargerStatus;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class StationSeedTest {

    @Test
    void oneChargerPerChargingPointOfTheSharedFile() {
        Map<String, DataInitializer.ChargerSeed> chargers = DataInitializer.chargersFromFile();

        assertThat(chargers).hasSize(28);
        assertThat(chargers).containsKeys("CP-460375-1", "CP-460375-2", "CP-175672-3", "CP-175673-4");
        assertThat(chargers).doesNotContainKeys("CP-460375-3", "CP-460464-1", "CP-462507-1");
    }

    @Test
    void simulatedStatusesMatchSessionService() {
        Map<String, DataInitializer.ChargerSeed> chargers = DataInitializer.chargersFromFile();

        assertThat(chargers.get("CP-460375-1").status()).isEqualTo(ChargerStatus.AVAILABLE);
        assertThat(chargers.get("CP-175672-2").status()).isEqualTo(ChargerStatus.AVAILABLE);
        assertThat(chargers.get("CP-175672-3").status()).isEqualTo(ChargerStatus.AVAILABLE);
        assertThat(chargers.get("CP-460375-2").status()).isEqualTo(ChargerStatus.OCCUPIED);
        assertThat(chargers.get("CP-175677-3").status()).isEqualTo(ChargerStatus.FAULTED);
        assertThat(chargers.values().stream().filter(s -> s.status() == ChargerStatus.AVAILABLE)).hasSize(20);
    }

    @Test
    void eachChargerKeepsThePowerOfItsChargingPoint() {
        Map<String, DataInitializer.ChargerSeed> chargers = DataInitializer.chargersFromFile();

        // memes puissances que session-service (connexions du fichier partage)
        assertThat(chargers.get("CP-175677-1").maxPowerKw()).isEqualTo(7.0);
        assertThat(chargers.get("CP-175670-1").maxPowerKw()).isEqualTo(22.0);
        assertThat(chargers.get("CP-460375-1").maxPowerKw()).isEqualTo(50.0);
        assertThat(chargers.get("CP-175672-3").maxPowerKw()).isEqualTo(150.0);
        assertThat(chargers.values()).allSatisfy(seed -> assertThat(seed.maxPowerKw()).isPositive());
    }
}
