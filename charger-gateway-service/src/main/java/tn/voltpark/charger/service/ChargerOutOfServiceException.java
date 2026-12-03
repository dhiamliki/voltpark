package tn.voltpark.charger.service;

/** Borne en panne, hors service ou supprimee. */
public class ChargerOutOfServiceException extends RuntimeException {
    private final String chargerId;

    public ChargerOutOfServiceException(String chargerId) {
        super("Borne hors service: " + chargerId);
        this.chargerId = chargerId;
    }

    public String getChargerId() {
        return chargerId;
    }
}
