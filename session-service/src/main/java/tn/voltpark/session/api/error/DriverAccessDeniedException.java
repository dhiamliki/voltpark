package tn.voltpark.session.api.error;

public class DriverAccessDeniedException extends RuntimeException {
    public DriverAccessDeniedException(String message) {
        super(message);
    }
}
