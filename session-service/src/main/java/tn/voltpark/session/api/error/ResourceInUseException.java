package tn.voltpark.session.api.error;

/** Suppression ou modification impossible tant que la ressource est utilisee (409). */
public class ResourceInUseException extends RuntimeException {
    public ResourceInUseException(String message) {
        super(message);
    }
}
