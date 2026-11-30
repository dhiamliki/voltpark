package tn.voltpark.session.config;

import io.swagger.v3.core.util.Yaml;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.media.Schema;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Map;

/**
 * La documentation generee (/v3/api-docs, Swagger UI) suit le contrat openapi/openapi.yaml.
 * Les operations restent generees depuis les controleurs (un ecart de chemin ou de methode
 * resterait visible) ; les reponses documentees du contrat (codes d'erreur ProblemDetail,
 * en-tetes Location), le schema ProblemDetail (errorCode, invalidParams, timestamp) et
 * StopSessionRequest (status=STOPPED seulement) sont repris du contrat.
 */
@Configuration
public class OpenApiConfig {

    static final String CONTRACT = "openapi/openapi.yaml";
    /** Le contrat declare ses chemins sans le prefixe, porte par l'URL du serveur. */
    static final String PREFIX = "/api/v1";
    /** Schemas repris tels quels du contrat (plus precis que ce que les classes Java permettent de generer). */
    static final String[] CONTRACT_SCHEMAS = {"ProblemDetail", "StopSessionRequest"};

    @Bean
    public OpenApiCustomizer contractResponses() {
        OpenAPI contract = readContract();
        return generated -> {
            if (generated.getPaths() == null || contract.getPaths() == null) {
                return;
            }
            generated.getPaths().forEach((path, item) -> {
                PathItem documented = contract.getPaths().get(path.startsWith(PREFIX) ? path.substring(PREFIX.length()) : path);
                if (documented == null) {
                    return;
                }
                Map<PathItem.HttpMethod, Operation> documentedOps = documented.readOperationsMap();
                item.readOperationsMap().forEach((method, operation) -> {
                    Operation source = documentedOps.get(method);
                    if (source != null && source.getResponses() != null) {
                        operation.setResponses(source.getResponses());
                    }
                });
            });
            // titre, description et version du contrat (les serveurs restent ceux generes : les chemins ont deja /api/v1)
            generated.setInfo(contract.getInfo());
            if (contract.getComponents() != null) {
                generated.getComponents().setResponses(contract.getComponents().getResponses());
                generated.getComponents().setHeaders(contract.getComponents().getHeaders());
                // ProblemDetail avec ses champs d'extension ; StopSessionRequest n'accepte que STOPPED
                for (String name : CONTRACT_SCHEMAS) {
                    @SuppressWarnings("rawtypes")
                    Schema schema = contract.getComponents().getSchemas().get(name);
                    if (schema != null) {
                        generated.getComponents().addSchemas(name, schema);
                    }
                }
            }
        };
    }

    static OpenAPI readContract() {
        try (InputStream in = new ClassPathResource(CONTRACT).getInputStream()) {
            return Yaml.mapper().readValue(in, OpenAPI.class);
        } catch (IOException e) {
            throw new UncheckedIOException("Lecture impossible de " + CONTRACT, e);
        }
    }
}
