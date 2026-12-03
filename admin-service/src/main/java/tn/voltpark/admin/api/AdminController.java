package tn.voltpark.admin.api;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "${ADMIN_CORS_ORIGIN:http://localhost:3001}")
public class AdminController {
    private final RestClient client;
    private static final ParameterizedTypeReference<List<Map<String, Object>>> LIST = new ParameterizedTypeReference<>() {};
    private static final ParameterizedTypeReference<Map<String, Object>> OBJECT = new ParameterizedTypeReference<>() {};

    public AdminController(@Value("${SESSION_SERVICE_URL:http://session-service:8081}") String baseUrl) {
        client = RestClient.builder().baseUrl(baseUrl).build();
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        List<Map<String, Object>> drivers = get("/api/v1/drivers");
        List<Map<String, Object>> stations = get("/api/v1/stations");
        List<Map<String, Object>> sessions = get("/api/v1/sessions");
        List<Map<String, Object>> invoices = get("/api/v1/invoices");
        Map<String, String> stationByCharger = new HashMap<>();
        for (var station : stations) for (var charger : list(station.get("chargers"))) stationByCharger.put(String.valueOf(charger.get("id")), String.valueOf(station.get("name")));
        Map<String, BigDecimal> revenue = new LinkedHashMap<>();
        for (var station : stations) revenue.put(String.valueOf(station.get("name")), BigDecimal.ZERO);
        Map<String, String> chargerBySession = new HashMap<>();
        for (var session : sessions) chargerBySession.put(String.valueOf(session.get("id")), String.valueOf(session.get("chargerId")));
        for (var invoice : invoices) {
            String station = stationByCharger.get(chargerBySession.get(String.valueOf(invoice.get("sessionId"))));
            if (station != null) revenue.merge(station, decimal(invoice.get("totalAmount")), BigDecimal::add);
        }
        return Map.of("drivers", drivers, "stations", stations, "sessions", sessions, "invoices", invoices,
                "metrics", Map.of("driverCount", drivers.size(), "stationCount", stations.size(), "sessionCount", sessions.size(), "revenue", revenue.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add)),
                "stationInvoices", revenue.entrySet().stream().map(entry -> Map.of("station", entry.getKey(), "totalAmount", entry.getValue(), "currency", "TND")).toList());
    }

    @PostMapping("/drivers")
    public ResponseEntity<Map<String, Object>> createDriver(@RequestBody AdminDriverCreateRequest request) {
        Map<String, Object> created = Objects.requireNonNull(client.post()
                .uri("/api/v1/drivers")
                .body(request)
                .retrieve()
                .body(OBJECT), "Session service returned an empty driver response");
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/drivers/{id}/block")
    public Map<String, Object> setDriverBlocked(
            @PathVariable Long id,
            @RequestBody AdminDriverBlockRequest request) {
        return patch("/api/v1/drivers/" + id + "/block", request);
    }

    @PatchMapping("/drivers/{id}/badge")
    public Map<String, Object> setBadgeActive(
            @PathVariable Long id,
            @RequestBody AdminBadgeStatusRequest request) {
        return patch("/api/v1/drivers/" + id + "/badge", request);
    }

    private List<Map<String, Object>> get(String path) { List<Map<String, Object>> result = client.get().uri(path).retrieve().body(LIST); return result == null ? List.of() : result; }
    private Map<String, Object> patch(String path, Object request) {
        return Objects.requireNonNull(client.patch()
                .uri(path)
                .body(request)
                .retrieve()
                .body(OBJECT), "Session service returned an empty driver response");
    }
    @SuppressWarnings("unchecked") private List<Map<String, Object>> list(Object value) { return value instanceof List<?> values ? (List<Map<String, Object>>) values : List.of(); }
    private BigDecimal decimal(Object value) { return value instanceof Number number ? BigDecimal.valueOf(number.doubleValue()) : BigDecimal.ZERO; }
}
