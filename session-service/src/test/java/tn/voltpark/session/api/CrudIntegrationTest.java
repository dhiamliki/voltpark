package tn.voltpark.session.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tn.voltpark.session.client.soap.ChargerSoapClient;
import tn.voltpark.session.support.FakeEnergyServer;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Modification et suppression des conducteurs, stations et bornes. */
@SpringBootTest(properties = FakeEnergyServer.ADDRESS_PROPERTY)
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CrudIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @MockBean
    private ChargerSoapClient chargerSoapClient;

    @BeforeEach
    void setUp() {
        FakeEnergyServer.INSTANCE.reset();
        FakeEnergyServer.INSTANCE.respondWith(4.0, 4.0, 0.0);
        when(chargerSoapClient.remoteStartTransaction(anyString(), anyInt(), anyString(), any(), anyString()))
                .thenReturn(new ChargerSoapClient.RemoteStartResult(true, 5001, "ok", false));
        when(chargerSoapClient.remoteStopTransaction(anyString(), anyInt())).thenReturn(true);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String body) throws Exception {
        return mvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private JsonNode create(String path, String body) throws Exception {
        return json.readTree(send(post("/api/v1" + path), body).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
    }

    private long newDriver(String email) throws Exception {
        return create("/drivers", "{\"name\":\"Crud\",\"email\":\"" + email + "\"}").get("id").asLong();
    }

    private long newDriver() throws Exception {
        return newDriver("crud-" + UUID.randomUUID() + "@voltpark.tn");
    }

    private long newStation() throws Exception {
        return create("/stations", "{\"name\":\"Crud\",\"city\":\"Gafsa\",\"pricePerKwh\":0.4,\"peakPricePerKwh\":0.5,"
                + "\"offPeakPricePerKwh\":0.3,\"idleFeePerMinute\":0.1}").get("id").asLong();
    }

    private String newCharger(long stationId) throws Exception {
        String id = "CP-" + UUID.randomUUID();
        create("/chargers", "{\"id\":\"" + id + "\",\"stationId\":" + stationId
                + ",\"maxPowerKw\":22,\"connectorType\":\"Type 2\"}");
        return id;
    }

    private String startSession(long driverId, String chargerId) throws Exception {
        return create("/sessions", "{\"driverId\":" + driverId + ",\"chargerId\":\"" + chargerId + "\"}").get("id").asText();
    }

    private void stop(String sessionId) throws Exception {
        send(patch("/api/v1/sessions/{id}", sessionId), "{\"status\":\"STOPPED\"}").andExpect(status().isOk());
    }

    private long reserve(long driverId, String chargerId) throws Exception {
        Instant start = Instant.now().plus(1, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);
        return create("/reservations", "{\"driverId\":" + driverId + ",\"chargerId\":\"" + chargerId + "\",\"startTime\":\""
                + start + "\",\"endTime\":\"" + start.plus(1, ChronoUnit.HOURS) + "\"}").get("id").asLong();
    }

    private void expectProblem(ResultActions result, int status) throws Exception {
        result.andExpect(status().is(status))
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
    }

    // ------------------------------------------------------------------ conducteurs

    @Test
    void deletedDriverDisappearsButItsHistoryStays() throws Exception {
        String email = "delete-" + UUID.randomUUID() + "@voltpark.tn";
        long driver = newDriver(email);
        String session = startSession(driver, newCharger(newStation()));
        stop(session);

        mvc.perform(delete("/api/v1/drivers/{id}", driver)).andExpect(status().isNoContent()).andExpect(content().string(""));

        expectProblem(mvc.perform(get("/api/v1/drivers/{id}", driver)), 404);
        expectProblem(mvc.perform(delete("/api/v1/drivers/{id}", driver)), 404);
        mvc.perform(get("/api/v1/drivers")).andExpect(jsonPath("$[?(@.id == " + driver + ")]").isEmpty());
        mvc.perform(get("/api/v1/sessions").param("driverId", "" + driver)).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/v1/sessions/{id}/invoice", session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.driverId").value(driver));
        // un conducteur supprime ne peut plus charger ; son email redevient libre
        expectProblem(send(post("/api/v1/sessions"), "{\"driverId\":" + driver + ",\"chargerId\":\"CP-175670-1\"}"), 404);
        newDriver(email);
    }

    @Test
    void driverInUseCannotBeDeleted() throws Exception {
        long driver = newDriver();
        String charger = newCharger(newStation());
        String session = startSession(driver, charger);
        expectProblem(mvc.perform(delete("/api/v1/drivers/{id}", driver)), 409);
        stop(session);

        long reservation = reserve(driver, charger);
        expectProblem(mvc.perform(delete("/api/v1/drivers/{id}", driver)), 409);
        mvc.perform(delete("/api/v1/reservations/{id}", reservation)).andExpect(status().isNoContent());

        mvc.perform(delete("/api/v1/drivers/{id}", driver)).andExpect(status().isNoContent());
        expectProblem(mvc.perform(delete("/api/v1/drivers/999999")), 404);
    }

    @Test
    void pendingSessionAlsoBlocksDeletion() throws Exception {
        when(chargerSoapClient.remoteStartTransaction(anyString(), anyInt(), anyString(), any(), anyString()))
                .thenReturn(new ChargerSoapClient.RemoteStartResult(false, null, "panne", true));
        long driver = newDriver();
        String charger = newCharger(newStation());
        String session = startSession(driver, charger);

        expectProblem(mvc.perform(delete("/api/v1/drivers/{id}", driver)), 409);
        expectProblem(mvc.perform(delete("/api/v1/chargers/{id}", charger)), 409);
        stop(session);
    }

    // ------------------------------------------------------------------ stations

    @Test
    void stationIsPartiallyUpdated() throws Exception {
        long station = newStation();
        send(patch("/api/v1/stations/{id}", station), "{\"name\":\"Nouveau nom\",\"city\":\"Tozeur\",\"latitude\":33.9,\"peakPricePerKwh\":0.9}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Nouveau nom"))
                .andExpect(jsonPath("$.city").value("Tozeur"))
                .andExpect(jsonPath("$.peakPricePerKwh").value(0.9))
                .andExpect(jsonPath("$.pricePerKwh").value(0.4));
        mvc.perform(get("/api/v1/stations/{id}", station)).andExpect(jsonPath("$.name").value("Nouveau nom"));

        expectProblem(send(patch("/api/v1/stations/{id}", station), "{\"latitude\":120}"), 400);
        expectProblem(send(patch("/api/v1/stations/{id}", station), "{\"name\":\"  \"}"), 400);
        expectProblem(send(patch("/api/v1/stations/999999"), "{\"name\":\"X\"}"), 404);
    }

    @Test
    void stationIsDeletedOnlyWithoutChargers() throws Exception {
        long station = newStation();
        String charger = newCharger(station);
        expectProblem(mvc.perform(delete("/api/v1/stations/{id}", station)), 409);

        mvc.perform(delete("/api/v1/chargers/{id}", charger)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/v1/stations/{id}", station)).andExpect(status().isNoContent());
        expectProblem(mvc.perform(get("/api/v1/stations/{id}", station)), 404);
        expectProblem(mvc.perform(get("/api/v1/stations/{id}/chargers", station)), 404);
        expectProblem(mvc.perform(delete("/api/v1/stations/{id}", station)), 404);
        expectProblem(mvc.perform(get("/api/v1/stations/999999/chargers")), 404);
    }

    // ------------------------------------------------------------------ bornes

    @Test
    void chargerIsPartiallyUpdated() throws Exception {
        String charger = newCharger(newStation());
        send(patch("/api/v1/chargers/{id}", charger), "{\"maxPowerKw\":50,\"connectorType\":\"CCS\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.maxPowerKw").value(50.0))
                .andExpect(jsonPath("$.connectorType").value("CCS"))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));
        send(patch("/api/v1/chargers/{id}", charger), "{\"status\":\"OUT_OF_SERVICE\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNAVAILABLE"));
        send(post("/api/v1/sessions"), "{\"driverId\":1,\"chargerId\":\"" + charger + "\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("CHARGER_OUT_OF_SERVICE"));

        expectProblem(send(patch("/api/v1/chargers/{id}", charger), "{\"maxPowerKw\":-1}"), 400);
        expectProblem(send(patch("/api/v1/chargers/{id}", charger), "{\"status\":\"CHARGING\"}"), 400);
        expectProblem(send(patch("/api/v1/chargers/NOPE"), "{\"maxPowerKw\":1}"), 404);
    }

    @Test
    void chargerInUseKeepsItsStatusAndCannotBeDeleted() throws Exception {
        long driver = newDriver();
        String charger = newCharger(newStation());
        String session = startSession(driver, charger);
        expectProblem(send(patch("/api/v1/chargers/{id}", charger), "{\"status\":\"OUT_OF_SERVICE\"}"), 409);
        send(patch("/api/v1/chargers/{id}", charger), "{\"maxPowerKw\":30}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CHARGING"));
        expectProblem(mvc.perform(delete("/api/v1/chargers/{id}", charger)), 409);
        stop(session);

        long reservation = reserve(driver, charger);
        expectProblem(mvc.perform(delete("/api/v1/chargers/{id}", charger)), 409);
        mvc.perform(delete("/api/v1/reservations/{id}", reservation)).andExpect(status().isNoContent());

        mvc.perform(delete("/api/v1/chargers/{id}", charger)).andExpect(status().isNoContent());
        expectProblem(mvc.perform(get("/api/v1/chargers/{id}", charger)), 404);
        expectProblem(mvc.perform(get("/api/v1/chargers/{id}/live-status", charger)), 404);
        expectProblem(mvc.perform(delete("/api/v1/chargers/{id}", charger)), 404);
        mvc.perform(get("/api/v1/sessions/{id}/invoice", session)).andExpect(status().isOk());
    }

    @Test
    void deletedChargerIdCanBeCreatedAgain() throws Exception {
        long station = newStation();
        String charger = newCharger(station);
        mvc.perform(delete("/api/v1/chargers/{id}", charger)).andExpect(status().isNoContent());

        create("/chargers", "{\"id\":\"" + charger + "\",\"stationId\":" + station + ",\"maxPowerKw\":11}");
        mvc.perform(get("/api/v1/stations/{id}/chargers", station))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].maxPowerKw").value(11.0))
                .andExpect(jsonPath("$[0].status").value("AVAILABLE"));
    }
}
