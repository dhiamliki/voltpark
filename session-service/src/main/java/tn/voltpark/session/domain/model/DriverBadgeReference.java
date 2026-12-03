package tn.voltpark.session.domain.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "driver_badge_references")
public class DriverBadgeReference {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "driver_badge_reference_generator")
    @SequenceGenerator(
            name = "driver_badge_reference_generator",
            sequenceName = "driver_badge_reference_sequence",
            allocationSize = 1
    )
    private Long id;

    protected DriverBadgeReference() {
    }

    public Long getId() {
        return id;
    }
}
