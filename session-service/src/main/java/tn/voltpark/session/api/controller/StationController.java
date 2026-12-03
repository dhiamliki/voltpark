package tn.voltpark.session.api.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import tn.voltpark.session.api.dto.ChargerResponse;
import tn.voltpark.session.api.dto.StationRequest;
import tn.voltpark.session.api.dto.StationResponse;
import tn.voltpark.session.api.dto.StationUpdateRequest;
import tn.voltpark.session.domain.service.StationService;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/v1/stations")
public class StationController {

    private final StationService stationService;

    public StationController(StationService stationService) {
        this.stationService = stationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED) // documente le 201 dans /v3/api-docs
    public ResponseEntity<StationResponse> createStation(@Valid @RequestBody StationRequest request) {
        StationResponse created = stationService.createStation(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{id}")
    public StationResponse getStation(@PathVariable Long id) {
        return stationService.getStation(id);
    }

    @PatchMapping("/{id}")
    public StationResponse updateStation(@PathVariable Long id, @Valid @RequestBody StationUpdateRequest request) {
        return stationService.updateStation(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteStation(@PathVariable Long id) {
        stationService.deleteStation(id);
    }

    @GetMapping
    public List<StationResponse> getAllStations() {
        return stationService.getAllStations();
    }

    @GetMapping("/{id}/chargers")
    public List<ChargerResponse> getChargersForStation(@PathVariable Long id) {
        return stationService.getChargersByStation(id);
    }
}
