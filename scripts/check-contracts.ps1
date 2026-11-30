# Verifie que toutes les copies des contrats et des donnees partagees sont identiques a l'original.
# Usage : .\scripts\check-contracts.ps1   (code de sortie 1 si une copie differe)
$root = Split-Path -Parent $PSScriptRoot
$script:status = 0

function Test-Same([string]$original, [string[]]$copies) {
    $expected = (Get-FileHash (Join-Path $root $original)).Hash
    foreach ($copy in $copies) {
        if ((Get-FileHash (Join-Path $root $copy)).Hash -eq $expected) {
            Write-Output "OK      $copy"
        } else {
            Write-Output "DIFFERE $copy (original : $original)"
            $script:status = 1
        }
    }
}

Test-Same "session-service/src/main/resources/openapi/openapi.yaml" @("contracts/openapi.yaml")
Test-Same "contracts/charger.xsd" @(
    "charger-gateway-service/src/main/resources/xsd/charger.xsd",
    "session-service/src/main/resources/xsd/charger.xsd")
Test-Same "energy-service/src/main/proto/energy/v1/energy.proto" @(
    "contracts/energy.proto",
    "session-service/src/main/proto/energy/v1/energy.proto",
    "charger-simulator/src/main/proto/energy/v1/energy.proto")
Test-Same "data/stations-tn.json" @(
    "session-service/src/main/resources/data/stations-tn.json",
    "charger-gateway-service/src/main/resources/data/stations-tn.json")
Test-Same "data/a1-path.json" @("frontend/src/data/a1-path.json")

exit $script:status
