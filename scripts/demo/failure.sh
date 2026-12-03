#!/bin/sh
# Demonstration des erreurs et des pannes, via l'API Gateway :
#   A. deux refus differents, tous deux 403 :
#      - compte bloque par l'administration : session-service refuse avant l'appel SOAP ;
#      - badge revoque sur les bornes : SOAP Fault BADGE_REFUSED, reponse metier de la borne :
#        pas de nouvel essai, pas de PENDING_START, le circuit breaker reste ferme.
#   B. charger-gateway-service arrete : nouveaux essais avec backoff, puis la session passe
#      en PENDING_START ; une fois le service revenu, POST /sessions/{id}/start-attempts la demarre.
#   C. energy-service arrete a l'arret d'une session : la session est cloturee et la facture
#      est creee en PENDING_ENERGY, puis recalculee quand energy-service est revenu.
#
# Usage : ./failure.sh
# Variables : GATEWAY_URL, DEMO_BADGE (TAG-002 par defaut), DEMO_CHARGER (CP-175672-2 par defaut)
. "$(dirname "$0")/common.sh"

BADGE="${DEMO_BADGE:-TAG-002}"
CHARGER="${DEMO_CHARGER:-CP-175672-2}"
info "Gateway : $GATEWAY_URL"

call GET /drivers
DRIVER_ID=$(echo "$BODY" | tr '}' '\n' | grep "\"badgeId\":\"$BADGE\"" | field id)
BLOCKED=$(echo "$BODY" | tr '}' '\n' | grep '"blocked":true' | head -n 1)
BLOCKED_ID=$(echo "$BLOCKED" | field id)
BLOCKED_BADGE=$(echo "$BLOCKED" | field badgeId)
REVOKED_ID=$(echo "$BODY" | tr '}' '\n' | grep '"badgeId":"TAG-005"' | field id)
[ -n "$DRIVER_ID" ] || fail "aucun conducteur avec le badge $BADGE"
[ -n "$BLOCKED_ID" ] || fail "aucun conducteur bloque"
[ -n "$REVOKED_ID" ] || fail "aucun conducteur avec le badge TAG-005"
info "conducteur id=$DRIVER_ID (badge $BADGE), compte bloque id=$BLOCKED_ID, badge revoque id=$REVOKED_ID, borne $CHARGER"

# Demarrage qui doit etre refuse : 403 avec ce errorCode, sinon la demonstration s'arrete.
assert_refused() {
    call POST /sessions "{\"driverId\":$1,\"chargerId\":\"$CHARGER\"}"
    ERROR_CODE=$(echo "$BODY" | field errorCode)
    info "$ERROR_CODE : $(echo "$BODY" | detail)"
    [ "$CODE" = "403" ] && [ "$ERROR_CODE" = "$2" ] || fail "attendu 403 $2"
}

# Nombre de demandes SOAP recues par la passerelle pour ce badge (journaux du conteneur).
soap_count() {
    docker logs charger-gateway-service 2>&1 | grep -c "SOAP RemoteStartTransaction request: .*idTag=$1,"
}

# ---------------------------------------------------------------- A
step "A1. Compte bloque par l'administration : attendu 403 DRIVER_BLOCKED, sans appel SOAP"
BEFORE=$(soap_count "$BLOCKED_BADGE")
assert_refused "$BLOCKED_ID" DRIVER_BLOCKED
SOAP=$(( $(soap_count "$BLOCKED_BADGE") - BEFORE ))
info "demandes SOAP recues par la passerelle : $SOAP"
[ "$SOAP" = "0" ] || fail "la borne n'aurait pas du etre appelee"

step "A2. Badge revoque sur la borne, 3 demarrages : attendu SOAP Fault BADGE_REFUSED -> 403, jamais reessaye"
BEFORE=$(soap_count TAG-005)
for attempt in 1 2 3; do
    assert_refused "$REVOKED_ID" BADGE_REFUSED
done
SOAP=$(( $(soap_count TAG-005) - BEFORE ))
info "demandes SOAP recues par la passerelle : $SOAP (3 demarrages, aucun nouvel essai)"
[ "$SOAP" = "3" ] || fail "attendu 3 demandes SOAP"

step "A3. Demarrage normal juste apres : attendu ACTIVE (le circuit n'a pas ete ouvert par les refus)"
call POST /sessions "{\"driverId\":$DRIVER_ID,\"chargerId\":\"$CHARGER\"}"
SESSION_ID=$(echo "$BODY" | field id)
STATUS=$(echo "$BODY" | field status)
info "session id=$SESSION_ID, statut $STATUS"
[ "$STATUS" = "ACTIVE" ] || fail "le circuit breaker devrait etre ferme"
stop_session "$SESSION_ID" >/dev/null
info "session arretee"

# ---------------------------------------------------------------- B
step "B1. Arret de charger-gateway-service (passerelle SOAP des bornes)"
docker stop charger-gateway-service >/dev/null && info "charger-gateway-service arrete"

step "B2. Demarrage d'une session : attendu 201 avec le statut PENDING_START (3 essais, puis fallback)"
START=$(date +%s)
call POST /sessions "{\"driverId\":$DRIVER_ID,\"chargerId\":\"$CHARGER\"}"
PENDING_ID=$(echo "$BODY" | field id)
info "session id=$PENDING_ID, statut $(echo "$BODY" | field status) (reponse en $(( $(date +%s) - START )) s)"

step "B3. Nouvel essai pendant la panne : attendu 502, la session reste PENDING_START"
call POST "/sessions/$PENDING_ID/start-attempts"
info "$(echo "$BODY" | detail)"

step "B4. Redemarrage de charger-gateway-service"
docker start charger-gateway-service >/dev/null
wait_healthy charger-gateway-service

step "B5. Nouvel essai : POST /sessions/{id}/start-attempts, attendu 200 et ACTIVE"
# le circuit du client SOAP peut encore etre ouvert quelques secondes apres la panne
for attempt in 1 2 3 4 5 6; do
    call POST "/sessions/$PENDING_ID/start-attempts"
    [ "$CODE" = "200" ] && break
    info "pas encore, nouvel essai dans 5 s"
    sleep 5
done
info "session id=$PENDING_ID, statut $(echo "$BODY" | field status), transaction borne $(echo "$BODY" | field transactionId)"
sleep 3
stop_session "$PENDING_ID"
info "statut $(echo "$BODY" | field status), energie $(echo "$BODY" | field totalEnergyKwh) kWh"

# ---------------------------------------------------------------- C
step "C1. Nouvelle session sur $CHARGER, la borne envoie ses mesures"
call POST /sessions "{\"driverId\":$DRIVER_ID,\"chargerId\":\"$CHARGER\"}"
SESSION_ID=$(echo "$BODY" | field id)
STATUS=$(echo "$BODY" | field status)
[ "$STATUS" = "ACTIVE" ] || fail "la session n'a pas demarre ($STATUS)"
info "session id=$SESSION_ID, statut $STATUS"
sleep 6

step "C2. Arret d'energy-service"
docker stop energy-service >/dev/null && info "energy-service arrete"

step "C3. Arret de la session : attendu 200, facture PENDING_ENERGY"
stop_session "$SESSION_ID"
info "statut $(echo "$BODY" | field status)"
call GET "/sessions/$SESSION_ID/invoice"
INVOICE_ID=$(echo "$BODY" | field id)
info "facture id=$INVOICE_ID, statut $(echo "$BODY" | field status), total $(echo "$BODY" | field totalAmount)"

step "C4. Recalcul pendant la panne : attendu 503"
call POST "/invoices/$INVOICE_ID/recalculation"
info "$(echo "$BODY" | detail)"

step "C5. Redemarrage d'energy-service"
docker start energy-service >/dev/null
wait_healthy energy-service

step "C6. Recalcul de la facture : attendu 200, statut ISSUED"
# le client gRPC se reconnecte apres quelques secondes
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12; do
    call POST "/invoices/$INVOICE_ID/recalculation"
    [ "$CODE" = "200" ] && break
    info "pas encore disponible, nouvel essai dans 5 s"
    sleep 5
done
info "statut $(echo "$BODY" | field status), energie $(echo "$BODY" | field totalEnergyKwh) kWh, total $(echo "$BODY" | field totalAmount) $(echo "$BODY" | field currency)"

step "Termine"
