package tn.voltpark.session.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.core.util.Yaml;
import io.swagger.v3.oas.models.OpenAPI;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.core.io.ClassPathResource;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tn.voltpark.session.client.soap.ChargerSoapClient;
import tn.voltpark.session.support.FakeEnergyServer;

import java.io.InputStream;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/**
 * Le contrat openapi.yaml et la documentation generee depuis les controleurs (/v3/api-docs)
 * decrivent les memes operations, avec les memes codes de reponse et les memes schemas.
 */
@SpringBootTest(properties = FakeEnergyServer.ADDRESS_PROPERTY)
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OpenApiContractTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @MockBean
    private ChargerSoapClient chargerSoapClient;

    @Test
    void generatedDocsMatchTheContract() throws Exception {
        OpenAPI contract;
        try (InputStream in = new ClassPathResource("openapi/openapi.yaml").getInputStream()) {
            contract = Yaml.mapper().readValue(in, OpenAPI.class);
        }
        Map<String, TreeSet<String>> expected = new TreeMap<>();
        contract.getPaths().forEach((path, item) -> item.readOperationsMap().forEach((method, op) ->
                expected.put(method.name().toLowerCase() + " /api/v1" + path, new TreeSet<>(op.getResponses().keySet()))));

        String body = mvc.perform(get("/v3/api-docs")).andReturn().getResponse().getContentAsString();
        JsonNode live = json.readTree(body);
        Map<String, TreeSet<String>> actual = new TreeMap<>();
        live.get("paths").fields().forEachRemaining(path -> path.getValue().fields().forEachRemaining(op -> {
            TreeSet<String> codes = new TreeSet<>();
            op.getValue().get("responses").fieldNames().forEachRemaining(codes::add);
            actual.put(op.getKey() + " " + path.getKey(), codes);
        }));

        assertThat(actual).isEqualTo(expected);
        TreeSet<String> liveSchemas = new TreeSet<>();
        live.get("components").get("schemas").fieldNames().forEachRemaining(liveSchemas::add);
        assertThat(liveSchemas).isEqualTo(new TreeSet<>(contract.getComponents().getSchemas().keySet()));
        assertThat(live.at("/components/schemas/ProblemDetail/properties").has("errorCode")).isTrue();
        assertThat(live.at("/components/schemas/StopSessionRequest/properties/status/enum").toString()).isEqualTo("[\"STOPPED\"]");
    }
}
