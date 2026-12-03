package tn.voltpark.admin.api;

/** Boolean et non boolean : un champ absent reste null et est refuse par session-service (400). */
public record AdminDriverBlockRequest(Boolean blocked) {
}
