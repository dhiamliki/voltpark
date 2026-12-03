package tn.voltpark.admin;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** API d'administration avec un faux session-service (vrai serveur HTTP) : reponses, erreurs et delais. */
@SpringBootTest(properties = {
        "voltpark.session-service.read-timeout-ms=500",
        "voltpark.cors.allowed-origins=http://localhost:3001,http://localhost:5173"})
@AutoConfigureMockMvc
class AdminApiTest {

    private record Reply(int status, String contentType, String body, long delayMs) {
    }

    private static final Map<String, Reply> REPLIES = new ConcurrentHashMap<>();
    private static final Map<String, String> RECEIVED = new ConcurrentHashMap<>();
    private static final HttpServer SESSION_SERVICE = startServer();

    @Autowired
    private MockMvc mvc;

    @DynamicPropertySource
    static void sessionServiceUrl(DynamicPropertyRegistry registry) {
        registry.add("voltpark.session-service.url",
                () -> "http://localhost:" + SESSION_SERVICE.getAddress().getPort());
    }

    @BeforeEach
    void reset() {
        REPLIES.clear();
        RECEIVED.clear();
    }

    @AfterAll
    static void stop() {
        SESSION_SERVICE.stop(0);
    }

    private static HttpServer startServer() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
            server.setExecutor(Executors.newCachedThreadPool(runnable -> {
                Thread thread = new Thread(runnable);
                thread.setDaemon(true);
                return thread;
            }));
            server.createContext("/", exchange -> {
                String key = exchange.getRequestMethod() + " " + exchange.getRequestURI().getPath();
                RECEIVED.put(key, new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                Reply reply = REPLIES.getOrDefault(key, new Reply(200, "application/json", "[]", 0));
                try {
                    Thread.sleep(reply.delayMs());
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                byte[] body = reply.body().getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", reply.contentType());
                exchange.sendResponseHeaders(reply.status(), reply.status() == 204 ? -1 : body.length);
                exchange.getResponseBody().write(body);
                exchange.close();
            });
            server.start();
            return server;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static void reply(String request, int status, String contentType, String body) {
        REPLIES.put(request, new Reply(status, contentType, body, 0));
    }

    @Test
    void overviewAggregatesSessionServiceData() throws Exception {
        reply("GET /api/v1/drivers", 200, "application/json", "[{\"id\":1},{\"id\":2}]");
        reply("GET /api/v1/stations", 200, "application/json",
                "[{\"id\":7,\"name\":\"Sousse\",\"chargers\":[{\"id\":\"CP-1\"}]}]");
        reply("GET /api/v1/sessions", 200, "application/json", "[{\"id\":\"s-1\",\"chargerId\":\"CP-1\"}]");
        reply("GET /api/v1/invoices", 200, "application/json", "[{\"sessionId\":\"s-1\",\"totalAmount\":4.5}]");

        mvc.perform(get("/api/admin/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.metrics.driverCount").value(2))
                .andExpect(jsonPath("$.metrics.revenue").value(4.5))
                .andExpect(jsonPath("$.stationInvoices[0].station").value("Sousse"));
    }

    @Test
    void revenueIsGroupedByStationIdNotByName() throws Exception {
        reply("GET /api/v1/stations", 200, "application/json", "["
                + "{\"id\":1,\"name\":\"Route Nationale 1\",\"address\":\"Route Nationale 1, Sfax\",\"chargers\":[{\"id\":\"CP-1\"}]},"
                + "{\"id\":6,\"name\":\"Route Nationale 1\",\"address\":\"Route Nationale 1, Bouchemma\",\"chargers\":[{\"id\":\"CP-6\"}]}]");
        reply("GET /api/v1/sessions", 200, "application/json",
                "[{\"id\":\"s-1\",\"chargerId\":\"CP-1\"},{\"id\":\"s-6\",\"chargerId\":\"CP-6\"}]");
        reply("GET /api/v1/invoices", 200, "application/json",
                "[{\"sessionId\":\"s-1\",\"totalAmount\":4.5},{\"sessionId\":\"s-6\",\"totalAmount\":2.0}]");

        mvc.perform(get("/api/admin/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stationInvoices.length()").value(2))
                .andExpect(jsonPath("$.stationInvoices[0].stationId").value(1))
                .andExpect(jsonPath("$.stationInvoices[0].city").value("Sfax"))
                .andExpect(jsonPath("$.stationInvoices[0].totalAmount").value(4.5))
                .andExpect(jsonPath("$.stationInvoices[1].city").value("Bouchemma"))
                .andExpect(jsonPath("$.stationInvoices[1].totalAmount").value(2.0))
                .andExpect(jsonPath("$.metrics.revenue").value(6.5));
    }

    @Test
    void driverIsCreatedAndBlockedThroughSessionService() throws Exception {
        reply("POST /api/v1/drivers", 201, "application/json", "{\"id\":9,\"badgeId\":\"TAG-006\"}");
        reply("PATCH /api/v1/drivers/9/block", 200, "application/json", "{\"id\":9,\"blocked\":true}");

        mvc.perform(post("/api/admin/drivers").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Test\",\"email\":\"test@voltpark.tn\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.badgeId").value("TAG-006"));
        mvc.perform(patch("/api/admin/drivers/9/block").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.blocked").value(true));
        assertThat(RECEIVED.get("PATCH /api/v1/drivers/9/block")).isEqualTo("{\"blocked\":true}");
    }

    @Test
    void revenueOfDeletedChargersIsNotLost() throws Exception {
        reply("GET /api/v1/stations", 200, "application/json", "[{\"id\":1,\"name\":\"A\",\"city\":\"Sfax\",\"chargers\":[]}]");
        reply("GET /api/v1/sessions", 200, "application/json", "[{\"id\":\"s-1\",\"chargerId\":\"CP-GONE\"}]");
        reply("GET /api/v1/invoices", 200, "application/json", "[{\"sessionId\":\"s-1\",\"totalAmount\":4.5}]");

        mvc.perform(get("/api/admin/overview"))
                .andExpect(jsonPath("$.stationInvoices[0].city").value("Sfax"))
                .andExpect(jsonPath("$.stationInvoices[1].totalAmount").value(4.5))
                .andExpect(jsonPath("$.metrics.revenue").value(4.5));
    }

    @Test
    void stationsAndChargersAreEditedAndDeletedThroughSessionService() throws Exception {
        reply("PATCH /api/v1/stations/3", 200, "application/json", "{\"id\":3,\"name\":\"N\"}");
        reply("PATCH /api/v1/chargers/CP-1", 200, "application/json", "{\"id\":\"CP-1\"}");
        reply("DELETE /api/v1/drivers/2", 204, "application/json", "");
        reply("DELETE /api/v1/stations/3", 409, "application/problem+json",
                "{\"title\":\"Ressource utilisée\",\"status\":409,\"detail\":\"Cette station a encore des bornes\"}");

        mvc.perform(patch("/api/admin/stations/3").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"N\"}"))
                .andExpect(status().isOk());
        assertThat(RECEIVED.get("PATCH /api/v1/stations/3")).isEqualTo("{\"name\":\"N\"}");
        mvc.perform(patch("/api/admin/chargers/CP-1").contentType(MediaType.APPLICATION_JSON).content("{\"maxPowerKw\":50}"))
                .andExpect(status().isOk());
        mvc.perform(delete("/api/admin/drivers/2")).andExpect(status().isNoContent());
        mvc.perform(delete("/api/admin/stations/3")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Cette station a encore des bornes"));
    }

    @Test
    void missingFieldIsNotTurnedIntoFalse() throws Exception {
        // corps vide : session-service doit pouvoir refuser (400), au lieu de debloquer le compte
        reply("PATCH /api/v1/drivers/9/block", 400, "application/problem+json",
                "{\"title\":\"Erreur de validation\",\"status\":400,\"invalidParams\":{\"blocked\":\"obligatoire\"}}");

        mvc.perform(patch("/api/admin/drivers/9/block").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.invalidParams.blocked").value("obligatoire"));
        assertThat(RECEIVED.get("PATCH /api/v1/drivers/9/block")).isEqualTo("{\"blocked\":null}");
    }

    @Test
    void sessionServiceProblemIsRelayed() throws Exception {
        reply("PATCH /api/v1/drivers/999/block", 404, "application/problem+json",
                "{\"type\":\"https://voltpark.tn/errors/not-found\",\"title\":\"Ressource introuvable\","
                        + "\"status\":404,\"detail\":\"Conducteur introuvable\"}");

        mvc.perform(patch("/api/admin/drivers/999/block").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocked\":true}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.type").value("https://voltpark.tn/errors/not-found"))
                .andExpect(jsonPath("$.detail").value("Conducteur introuvable"));
    }

    @Test
    void internalErrorOfSessionServiceBecomes502() throws Exception {
        reply("GET /api/v1/drivers", 500, "text/plain", "boom");

        mvc.perform(get("/api/admin/overview"))
                .andExpect(status().isBadGateway())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
    }

    @Test
    void slowSessionServiceGives504AfterTheReadTimeout() throws Exception {
        REPLIES.put("GET /api/v1/drivers", new Reply(200, "application/json", "[]", 3000));

        long start = System.nanoTime();
        mvc.perform(get("/api/admin/overview"))
                .andExpect(status().isGatewayTimeout())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
        assertThat((System.nanoTime() - start) / 1_000_000).isLessThan(2500);
    }

    @Test
    void invalidJsonGives400ProblemDetail() throws Exception {
        mvc.perform(patch("/api/admin/drivers/1/block").contentType(MediaType.APPLICATION_JSON).content("{oops"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
    }

    @Test
    void corsAllowsOnlyTheConfiguredOrigins() throws Exception {
        mvc.perform(options("/api/admin/drivers/1/block").header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "PATCH"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173"));
        mvc.perform(options("/api/admin/drivers/1/block").header(HttpHeaders.ORIGIN, "http://evil.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "PATCH"))
                .andExpect(status().isForbidden());
    }
}
