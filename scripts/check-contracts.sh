#!/bin/sh
# Verifie que toutes les copies des contrats et des donnees partagees sont identiques a l'original.
# Usage : ./scripts/check-contracts.sh   (code de sortie 1 si une copie differe)
cd "$(dirname "$0")/.." || exit 1
status=0

same() {
    original="$1"
    shift
    for copy in "$@"; do
        if cmp -s "$original" "$copy"; then
            echo "OK      $copy"
        else
            echo "DIFFERE $copy (original : $original)"
            status=1
        fi
    done
}

same session-service/src/main/resources/openapi/openapi.yaml contracts/openapi.yaml
same contracts/charger.xsd \
    charger-gateway-service/src/main/resources/xsd/charger.xsd \
    session-service/src/main/resources/xsd/charger.xsd
same energy-service/src/main/proto/energy/v1/energy.proto \
    contracts/energy.proto \
    session-service/src/main/proto/energy/v1/energy.proto \
    charger-simulator/src/main/proto/energy/v1/energy.proto
same data/stations-tn.json \
    session-service/src/main/resources/data/stations-tn.json \
    charger-gateway-service/src/main/resources/data/stations-tn.json
same data/a1-path.json frontend/src/data/a1-path.json

exit $status
