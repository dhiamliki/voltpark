package tn.voltpark.session.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.voltpark.session.domain.model.Charger;

import java.util.List;

@Repository
public interface ChargerRepository extends JpaRepository<Charger, String> {
    List<Charger> findByStationIdAndDeletedFalse(Long stationId);
    List<Charger> findByDeletedFalse();
    Optional<Charger> findByIdAndDeletedFalse(String id);
    boolean existsByIdAndDeletedFalse(String id);
    boolean existsByStationIdAndDeletedFalse(Long stationId);
}
