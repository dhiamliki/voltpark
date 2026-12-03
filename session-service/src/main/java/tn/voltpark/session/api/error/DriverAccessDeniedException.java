package tn.voltpark.session.api.error;

/** Conducteur refuse par session-service, avant tout appel SOAP (403 avec errorCode). */
public class DriverAccessDeniedException extends RuntimeException {

    /** compte bloque par l'administration */
    public static final String DRIVER_BLOCKED = "DRIVER_BLOCKED";
    /** badge desactive dans session-service */
    public static final String BADGE_DISABLED = "BADGE_DISABLED";

    private final String errorCode;

    public DriverAccessDeniedException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
