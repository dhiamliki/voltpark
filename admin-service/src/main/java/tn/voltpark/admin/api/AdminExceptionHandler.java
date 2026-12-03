package tn.voltpark.admin.api;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.net.URI;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpTimeoutException;
import java.time.Instant;
import java.util.Set;
import java.util.concurrent.TimeoutException;

/**
 * Toutes les erreurs au format ProblemDetail (RFC 7807).
 *
 * - reponse d'erreur de session-service (400, 404, 409, 502, 503...) : transmise telle quelle ;
 * - session-service injoignable : 503 ; trop lent : 504 ;
 * - autre reponse inattendue de session-service : 502.
 * Les erreurs de Spring MVC (JSON illisible, URL inconnue...) sont traitees par la classe mere.
 */
@RestControllerAdvice
public class AdminExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(AdminExceptionHandler.class);
    /** Erreurs 5xx qui ont un sens pour l'appelant (une 500 de session-service devient une 502). */
    private static final Set<Integer> RELAYED_5XX = Set.of(502, 503, 504);

    @ExceptionHandler(RestClientResponseException.class)
    public ProblemDetail handleSessionServiceError(RestClientResponseException ex) {
        HttpStatusCode status = ex.getStatusCode();
        if (status.is4xxClientError() || RELAYED_5XX.contains(status.value())) {
            ProblemDetail problem = readProblem(ex);
            if (problem != null) {
                problem.setStatus(status.value());
                return problem;
            }
        }
        log.warn("Unexpected response from session-service: {}", status);
        return problem(HttpStatus.BAD_GATEWAY, "Réponse inattendue de session-service", "bad-gateway",
                "Le service des sessions a renvoyé une erreur (" + status.value() + ").");
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ProblemDetail handleSessionServiceUnreachable(ResourceAccessException ex) {
        log.warn("session-service call failed: {}", ex.getMessage());
        if (isReadTimeout(ex)) {
            return problem(HttpStatus.GATEWAY_TIMEOUT, "Service trop lent", "gateway-timeout",
                    "Le service des sessions n'a pas répondu à temps. L'opération a peut-être abouti : actualisez avant de réessayer.");
        }
        return problem(HttpStatus.SERVICE_UNAVAILABLE, "Service indisponible", "service-unavailable",
                "Le service des sessions est injoignable. Réessayez dans quelques instants.");
    }

    /** Reponse illisible (corps non JSON, par exemple). */
    @ExceptionHandler(RestClientException.class)
    public ProblemDetail handleUnreadableResponse(RestClientException ex) {
        log.warn("Unreadable response from session-service: {}", ex.getMessage());
        return problem(HttpStatus.BAD_GATEWAY, "Réponse inattendue de session-service", "bad-gateway",
                "La réponse du service des sessions est illisible.");
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleGeneric(Exception ex) {
        log.error("Unhandled internal server error", ex);
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "Erreur interne du serveur", "internal-error",
                "Une erreur interne inattendue est survenue");
    }

    /** Connexion etablie mais reponse trop lente (l'exception d'origine peut etre emballee plusieurs fois). */
    private static boolean isReadTimeout(Throwable ex) {
        for (Throwable cause = ex; cause != null; cause = cause.getCause()) {
            if (cause instanceof HttpConnectTimeoutException) {
                return false;
            }
            // JdkClientHttpRequest signale le delai de lecture par une TimeoutException
            if (cause instanceof HttpTimeoutException || cause instanceof TimeoutException) {
                return true;
            }
        }
        return false;
    }

    private static ProblemDetail readProblem(RestClientResponseException ex) {
        try {
            return ex.getResponseBodyAs(ProblemDetail.class);
        } catch (RuntimeException e) {
            return null; // pas un ProblemDetail
        }
    }

    private static ProblemDetail problem(HttpStatus status, String title, String type, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setType(URI.create("https://voltpark.tn/errors/" + type));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }
}
