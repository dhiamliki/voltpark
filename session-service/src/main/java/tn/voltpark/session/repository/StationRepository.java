package tn.voltpark.session.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.voltpark.session.domain.model.Station;

@Repository
public interface StationRepository extends JpaRepository<Station, Long> {
    List<Station> findByDeletedFalse();
    Optional<Station> findByIdAndDeletedFalse(Long id);
    boolean existsByIdAndDeletedFalse(Long id);
}
