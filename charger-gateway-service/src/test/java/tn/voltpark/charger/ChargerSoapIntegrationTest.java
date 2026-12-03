package tn.voltpark.charger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.ws.test.server.MockWebServiceClient;
import org.springframework.ws.test.server.ResponseActions;
import org.springframework.xml.transform.StringSource;
import tn.voltpark.charger.config.DataInitializer;
import tn.voltpark.charger.model.AuthorizedBadge;
import tn.voltpark.charger.model.ChargerStation;
import tn.voltpark.charger.repository.AuthorizedBadgeRepository;
import tn.voltpark.charger.repository.ChargerStationRepository;
import tn.voltpark.charger.ws.ChargerStatus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.springframework.ws.test.server.RequestCreators.withPayload;
import static org.springframework.ws.test.server.ResponseMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
public class ChargerSoapIntegrationTest {

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private ChargerStationRepository chargerRepository;

    @Autowired
    private AuthorizedBadgeRepository badgeRepository;

    @Autowired
    private DataInitializer dataInitializer;

    private MockWebServiceClient client;

    @BeforeEach
    public void setup() {
        client = MockWebServiceClient.createClient(applicationContext);

        chargerRepository.deleteAll();
        badgeRepository.deleteAll();

        chargerRepository.save(new ChargerStation("CP-460375-1", ChargerStatus.AVAILABLE));
        ChargerStation occupied = new ChargerStation("CP-TUN-OCCUPIED", ChargerStatus.OCCUPIED);
        occupied.setCurrentTransactionId(9999);
        occupied.setCurrentIdTag("TAG-OCC");
        chargerRepository.save(occupied);

        badgeRepository.save(new AuthorizedBadge("TAG-001", "driver-1", true));
        badgeRepository.save(new AuthorizedBadge("TAG-BLOCKED", "driver-2", false));
    }

    @Test
    public void generatedTagIsRefusedUntilItIsRegistered() {
        // le format TAG-### ne suffit pas : le badge doit etre dans charger-db
        assertBadgeRefused("TAG-999");

        registerBadge("TAG-999").andExpect(noFault())
                .andExpect(xpath("//ns2:active", namespaces()).evaluatesTo("true"));
        // deuxieme appel (nouvel essai de session-service) : meme reponse, pas de doublon
        registerBadge("TAG-999").andExpect(noFault());

        start("TAG-999").andExpect(noFault())
                .andExpect(xpath("//ns2:status", namespaces()).evaluatesTo("ACCEPTED"));
    }

    @Test
    public void registeringARevokedBadgeDoesNotReactivateIt() {
        registerBadge("TAG-BLOCKED").andExpect(noFault())
                .andExpect(xpath("//ns2:active", namespaces()).evaluatesTo("false"));
        assertBadgeRefused("TAG-BLOCKED");
    }

    private ResponseActions registerCharger(String chargerId, String fields) {
        return client.sendRequest(withPayload(new StringSource("""
                <ns2:RegisterChargerRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>%s</ns2:chargerId>%s
                </ns2:RegisterChargerRequest>
                """.formatted(chargerId, fields))));
    }

    private ResponseActions startOn(String chargerId) {
        return client.sendRequest(withPayload(new StringSource("""
                <ns2:RemoteStartTransactionRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>%s</ns2:chargerId>
                    <ns2:idTag>TAG-001</ns2:idTag>
                </ns2:RemoteStartTransactionRequest>
                """.formatted(chargerId))));
    }

    @Test
    public void registeredChargerCanChargeThenBeUpdatedAndRetired() {
        startOn("CP-NEW").andExpect(clientOrSenderFault())
                .andExpect(xpath("//ns2:errorCode", namespaces()).evaluatesTo("CHARGER_NOT_FOUND"));

        String fields = "<ns2:stationId>7</ns2:stationId><ns2:maxPowerKw>50</ns2:maxPowerKw>"
                + "<ns2:connectorType>CCS</ns2:connectorType><ns2:active>true</ns2:active>";
        registerCharger("CP-NEW", fields).andExpect(noFault())
                .andExpect(xpath("//ns2:status", namespaces()).evaluatesTo("AVAILABLE"));
        // nouvel essai de session-service : idempotent
        registerCharger("CP-NEW", fields).andExpect(noFault());
        ChargerStation created = chargerRepository.findByChargerId("CP-NEW").orElseThrow();
        assertThat(created.getStationId()).isEqualTo("7");
        assertThat(created.getMaxPowerKw()).isEqualTo(50.0);
        assertThat(created.getConnectorType()).isEqualTo("CCS");

        // modification partielle : le reste ne change pas
        registerCharger("CP-NEW", "<ns2:maxPowerKw>22</ns2:maxPowerKw>").andExpect(noFault());
        ChargerStation updated = chargerRepository.findByChargerId("CP-NEW").orElseThrow();
        assertThat(updated.getMaxPowerKw()).isEqualTo(22.0);
        assertThat(updated.getConnectorType()).isEqualTo("CCS");

        registerCharger("CP-NEW", "<ns2:active>false</ns2:active>").andExpect(noFault())
                .andExpect(xpath("//ns2:status", namespaces()).evaluatesTo("UNAVAILABLE"));
        startOn("CP-NEW").andExpect(clientOrSenderFault())
                .andExpect(xpath("//ns2:ChargerOutOfServiceDetail/ns2:errorCode", namespaces()).evaluatesTo("CHARGER_OUT_OF_SERVICE"));

        registerCharger("CP-NEW", "<ns2:active>true</ns2:active>").andExpect(noFault());
        startOn("CP-NEW").andExpect(noFault());
    }

    @Test
    public void chargerStatusCannotChangeDuringATransaction() {
        startOn("CP-460375-1").andExpect(noFault());

        registerCharger("CP-460375-1", "<ns2:active>false</ns2:active>").andExpect(clientOrSenderFault())
                .andExpect(xpath("//ns2:errorCode", namespaces()).evaluatesTo("CHARGER_OCCUPIED"));
        registerCharger("CP-460375-1", "<ns2:maxPowerKw>30</ns2:maxPowerKw>").andExpect(noFault())
                .andExpect(xpath("//ns2:status", namespaces()).evaluatesTo("CHARGING"));
    }

    @Test
    public void demoBadgesAreSeededWithSamiRevoked() {
        badgeRepository.deleteAll();
        dataInitializer.run();
        dataInitializer.run();

        assertThat(badgeRepository.findAll()).extracting(AuthorizedBadge::getIdTag, AuthorizedBadge::isActive)
                .containsExactlyInAnyOrder(tuple("TAG-001", true), tuple("TAG-002", true), tuple("TAG-003", true),
                        tuple("TAG-004", true), tuple("TAG-005", false));
        assertBadgeRefused("TAG-005");
    }

    @Test
    public void testRemoteStartTransaction_Success() {
        String request = """
                <ns2:RemoteStartTransactionRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>CP-460375-1</ns2:chargerId>
                    <ns2:connectorId>1</ns2:connectorId>
                    <ns2:idTag>TAG-001</ns2:idTag>
                </ns2:RemoteStartTransactionRequest>
                """;

        client.sendRequest(withPayload(new StringSource(request)))
                .andExpect(noFault())
                .andExpect(xpath("//ns2:status", namespaces()).evaluatesTo("ACCEPTED"))
                .andExpect(xpath("//ns2:transactionId", namespaces()).exists());
    }

    @Test
    public void testRemoteStartTransaction_ChargerNotFound_SoapFault() {
        String request = """
                <ns2:RemoteStartTransactionRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>CP-UNKNOWN</ns2:chargerId>
                    <ns2:connectorId>1</ns2:connectorId>
                    <ns2:idTag>TAG-001</ns2:idTag>
                </ns2:RemoteStartTransactionRequest>
                """;

        client.sendRequest(withPayload(new StringSource(request)))
                .andExpect(clientOrSenderFault())
                .andExpect(xpath("//ns2:ChargerNotFoundDetail/ns2:errorCode", namespaces()).evaluatesTo("CHARGER_NOT_FOUND"))
                .andExpect(xpath("//ns2:ChargerNotFoundDetail/ns2:chargerId", namespaces()).evaluatesTo("CP-UNKNOWN"));
    }

    @Test
    public void testRemoteStartTransaction_ChargerOccupied_SoapFault() {
        String request = """
                <ns2:RemoteStartTransactionRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>CP-TUN-OCCUPIED</ns2:chargerId>
                    <ns2:connectorId>1</ns2:connectorId>
                    <ns2:idTag>TAG-001</ns2:idTag>
                </ns2:RemoteStartTransactionRequest>
                """;

        client.sendRequest(withPayload(new StringSource(request)))
                .andExpect(clientOrSenderFault())
                .andExpect(xpath("//ns2:ChargerOccupiedDetail/ns2:errorCode", namespaces()).evaluatesTo("CHARGER_OCCUPIED"))
                .andExpect(xpath("//ns2:ChargerOccupiedDetail/ns2:chargerId", namespaces()).evaluatesTo("CP-TUN-OCCUPIED"));
    }

    @Test
    public void testRemoteStartTransaction_BadgeRefused_SoapFault() {
        String request = """
                <ns2:RemoteStartTransactionRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>CP-460375-1</ns2:chargerId>
                    <ns2:connectorId>1</ns2:connectorId>
                    <ns2:idTag>TAG-BLOCKED</ns2:idTag>
                </ns2:RemoteStartTransactionRequest>
                """;

        client.sendRequest(withPayload(new StringSource(request)))
                .andExpect(clientOrSenderFault())
                .andExpect(xpath("//ns2:BadgeRefusedDetail/ns2:errorCode", namespaces()).evaluatesTo("BADGE_REFUSED"))
                .andExpect(xpath("//ns2:BadgeRefusedDetail/ns2:idTag", namespaces()).evaluatesTo("TAG-BLOCKED"));
    }

    private ResponseActions start(String tag) {
        return client.sendRequest(withPayload(new StringSource("""
                <ns2:RemoteStartTransactionRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>CP-460375-1</ns2:chargerId>
                    <ns2:connectorId>1</ns2:connectorId>
                    <ns2:idTag>%s</ns2:idTag>
                </ns2:RemoteStartTransactionRequest>
                """.formatted(tag))));
    }

    private ResponseActions registerBadge(String tag) {
        return client.sendRequest(withPayload(new StringSource("""
                <ns2:RegisterBadgeRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:idTag>%s</ns2:idTag>
                    <ns2:driverId>driver-9</ns2:driverId>
                </ns2:RegisterBadgeRequest>
                """.formatted(tag))));
    }

    private void assertBadgeRefused(String tag) {
        start(tag).andExpect(clientOrSenderFault())
                .andExpect(xpath("//ns2:BadgeRefusedDetail/ns2:errorCode", namespaces()).evaluatesTo("BADGE_REFUSED"))
                .andExpect(xpath("//ns2:BadgeRefusedDetail/ns2:idTag", namespaces()).evaluatesTo(tag));
    }

    @Test
    public void testGetChargerStatus() {
        String request = """
                <ns2:GetChargerStatusRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>CP-460375-1</ns2:chargerId>
                </ns2:GetChargerStatusRequest>
                """;

        client.sendRequest(withPayload(new StringSource(request)))
                .andExpect(noFault())
                .andExpect(xpath("//ns2:chargerId", namespaces()).evaluatesTo("CP-460375-1"))
                .andExpect(xpath("//ns2:status", namespaces()).evaluatesTo("AVAILABLE"));
    }

    @Test
    public void testRemoteStopTransaction() {
        String request = """
                <ns2:RemoteStopTransactionRequest xmlns:ns2="http://voltpark.tn/charger/ws">
                    <ns2:chargerId>CP-TUN-OCCUPIED</ns2:chargerId>
                    <ns2:transactionId>9999</ns2:transactionId>
                </ns2:RemoteStopTransactionRequest>
                """;

        client.sendRequest(withPayload(new StringSource(request)))
                .andExpect(noFault())
                .andExpect(xpath("//ns2:status", namespaces()).evaluatesTo("ACCEPTED"));
    }

    private static java.util.Map<String, String> namespaces() {
        return java.util.Map.of("ns2", "http://voltpark.tn/charger/ws");
    }
}
