# VoltPark

[![CI](https://github.com/dhiamliki/voltpark/actions/workflows/ci.yml/badge.svg)](https://github.com/dhiamliki/voltpark/actions/workflows/ci.yml)

VoltPark est une plateforme de recharge de véhicules électriques. Un conducteur choisit une borne sur la carte, lance la charge, la suit en direct, l'arrête et reçoit sa facture (heures pleines / heures creuses, frais d'occupation).

Le projet assemble trois styles d'API :

- **REST** : l'API publique (conducteurs, stations, bornes, réservations, sessions, factures) ;
- **SOAP** : les anciennes bornes, qui ne parlent qu'un protocole SOAP inspiré d'OCPP 1.5, derrière une passerelle dédiée ;
- **gRPC** : les mesures d'énergie envoyées en continu par les bornes, le suivi en direct et le bilan de chaque session.

## Aperçu

| Carte | Ma charge |
|---|---|
| ![Carte des stations](docs/screenshots/carte.png)<br>Les stations réelles et la fiche d'une station | ![Charge en direct](docs/screenshots/live.png)<br>Puissance, énergie et batterie en direct (gRPC → SSE) |
| ![Charge terminée](docs/screenshots/receipt.png)<br>**Charge terminée** : la facture calculée HP / HC | ![Console d'administration](docs/screenshots/admin.png)<br>**Administration** : indicateurs et revenus par station |

| Carte (téléphone) | Ma charge (téléphone) | Charge terminée (téléphone) |
|---|---|---|
| ![Carte sur téléphone](docs/screenshots/carte-mobile.png)<br>Trouver une borne | ![Ma charge sur téléphone](docs/screenshots/live-mobile.png)<br>Suivre la charge | ![Reçu sur téléphone](docs/screenshots/receipt-mobile.png)<br>Récapitulatif et montant |

## Démarrage rapide

Prérequis : **Docker Desktop** (ou Docker Engine + Compose v2), environ 4 Go de mémoire libre et un accès à Internet (images Docker, fond de carte).

```bash
git clone https://github.com/dhiamliki/voltpark.git
cd voltpark
cp .env.example .env
docker compose up -d --build --wait
```

Le premier build prend quelques minutes. `--wait` rend la main quand les 11 conteneurs (8 services et 3 bases) sont en bonne santé. Ouvrir ensuite **http://localhost:3000** et choisir un compte de démonstration. La console d'administration est disponible sur **http://localhost:3001**.

Pour tout arrêter : `docker compose down` (garde les données) ou `docker compose down -v` (efface les bases ; les données de démonstration sont recréées au démarrage suivant).

## Adresses

| Élément | URL |
|---|---|
| Application (frontend) | http://localhost:3000 |
| API REST, via la gateway | http://localhost:8080/api/v1/stations (toutes les routes sous `/api/v1`) |
| Swagger UI | http://localhost:8080/swagger-ui.html (ou directement http://localhost:8081/swagger-ui.html) |
| Contrat OpenAPI généré | http://localhost:8080/v3/api-docs |
| WSDL (SOAP) | http://localhost:8082/ws/charger.wsdl |
| gRPC (energy-service, réflexion activée) | `localhost:9090` |
| Routes de la gateway | http://localhost:8080/actuator/gateway/routes |
| Santé des services | http://localhost:8080/actuator/health, `:8081`, `:8082`, `:8083`, `:8090` (même chemin) |
| Console d'administration | http://localhost:3001 |
| API d'administration | http://localhost:8090/api/admin/overview |

Les ports se changent dans `.env` (`*_HOST_PORT`) : voir « Dépannage ».

## Comptes de démonstration

Il n'y a pas de mot de passe : on choisit un compte dans « Comptes de démonstration » sur l'écran d'accueil (il est retenu dans le navigateur ; « Se déconnecter » est dans le menu de l'avatar). On peut aussi choisir un compte, se connecter par e-mail ou badge, ou créer un compte dans **Paramètres** (le badge généré est affiché après la création). Les stations se consultent sans compte, mais un compte est obligatoire pour charger : `POST /sessions` sans conducteur donne 400, avec un conducteur inconnu 404.

| Conducteur | Badge | Compte (session-service) | Badge sur les bornes (charger-db) | Ce que le compte montre |
|---|---|---|---|---|
| Amine Gharbi | `TAG-001` | actif | actif | charge normale |
| Leila Hamdi | `TAG-002` | actif | actif | charge normale (utilisé par les scripts de démonstration) |
| Karim Jaziri | `TAG-003` | actif | actif | charge normale |
| Nour Chaabane | `TAG-004` | **bloqué** | actif | refus par session-service : 403 `DRIVER_BLOCKED`, la borne n'est pas appelée |
| Sami Riahi | `TAG-005` | actif | **révoqué** | refus par la borne : SOAP Fault `BADGE_REFUSED`, 403 « Badge refusé par la borne » |

### Les deux refus

| | Accès refusé par session-service | Badge refusé par la borne |
|---|---|---|
| Qui décide | l'administration (console, `PATCH /drivers/{id}/block` ou `/badge`) | la liste des badges de charger-gateway-service (`charger-db`) |
| Quand | avant tout appel SOAP (réservations comprises) | pendant `RemoteStartTransaction` |
| Réponse | 403, `errorCode` `DRIVER_BLOCKED` ou `BADGE_DISABLED` | SOAP Fault `BADGE_REFUSED`, traduite en 403 avec `errorCode` `BADGE_REFUSED` |
| Cas | compte bloqué, badge désactivé dans session-service | badge inconnu ou inactif dans `charger-db` |

Dans les deux cas rien n'est créé, il n'y a pas de nouvel essai et le circuit breaker reste fermé : un refus n'est pas une panne. Activer un badge dans la console ne lève pas une révocation sur les bornes : ce sont deux listes indépendantes.

Les bornes n'acceptent **que** les badges présents et actifs dans `charger-db` ; le format `TAG-###` ne suffit pas. À la création d'un conducteur, session-service génère le badge puis l'enregistre auprès de la passerelle (opération SOAP `RegisterBadge`, réessayée car idempotente). Si la passerelle est injoignable, la création est annulée (502) : il n'y a jamais de conducteur avec un badge inconnu des bornes. Enregistrer un badge révoqué ne le réactive pas.

## Architecture

```
                         navigateur
                             |
                       +-----------+   HTTP /api/v1/**    +-------------+
                       | frontend  | -------------------> | api-gateway |  Spring Cloud Gateway :8080
                       |  :3000    |                      +-------------+  (CORS, retry GET, circuit breaker)
                       +-----------+                             | REST
                                                                 v
   +-------------------------+   SOAP (WebServiceTemplate)  +-----------------+   gRPC unaire GetSessionEnergy
   | charger-gateway-service | <--------------------------- | session-service | ---------------------------+
   |  SOAP :8082             |   RemoteStart/Stop, Status,  |  REST :8081     | <-----------------------+   |
   +-------------------------+                              +-----------------+  gRPC WatchSession     |   |
               | REST interne POST/DELETE /api/simulations         | SSE /sessions/{id}/live (flux)  |   v
               v                                                   +---------> frontend   +----------------+
   +-------------------+   gRPC client streaming StreamMeterValues                        | energy-service |
   | charger-simulator | -----------------------------------------------------------------> |  gRPC :9090    |
   |  (interne :8084)  |                                                                  +----------------+
   +-------------------+

   admin-frontend :3001  -- REST /api/admin/** --> admin-service :8090
                                                   -- REST /api/v1/** --> session-service :8081

   session-db, charger-db, energy-db : une base PostgreSQL par service (volumes Docker)
```

| Service | Rôle | Style | Port hôte | Base |
|---|---|---|---|---|
| `frontend` | application du conducteur (React, TypeScript, Vite, servie par nginx) | client HTTP | 3000 | aucune |
| `api-gateway` | point d'entrée unique, CORS, retry, circuit breaker, `X-Request-Id` | Spring Cloud Gateway | 8080 | aucune |
| `session-service` | conducteurs, stations, bornes, réservations, sessions, factures | REST `/api/v1` | 8081 | `session-db` |
| `admin-frontend` | console d'administration (React, TypeScript, Vite, servie par nginx) | client HTTP `/api/admin` | 3001 | aucune |
| `admin-service` | tableau de bord (agrégation) et opérations d'administration : conducteurs, stations, bornes | REST `/api/admin` | 8090 | aucune (délègue à `session-service`) |
| `charger-gateway-service` | passerelle vers les bornes SOAP (contract-first) | SOAP | 8082 | `charger-db` |
| `energy-service` | mesures d'énergie, heures pleines / creuses, suivi en direct | gRPC (+ actuator HTTP) | 9090 (8083) | `energy-db` |
| `charger-simulator` | bornes simulées : une mesure par seconde pendant une charge | client gRPC | non publié (8084 interne) | aucune |

Appels entre services (tous par le DNS Docker Compose, réseau `voltpark-net`) :

1. frontend → api-gateway → session-service : **REST** (HTTP/JSON) ;
2. admin-frontend → admin-service → session-service : **REST** pour le tableau de bord et la gestion des conducteurs, stations et bornes ;
3. session-service → charger-gateway-service : **SOAP** (`RemoteStartTransaction`, `RemoteStopTransaction`, `GetChargerStatus`, `RegisterBadge`, `RegisterCharger`) ;
4. session-service → energy-service : **gRPC** unaire `GetSessionEnergy` (bilan à l'arrêt) et server streaming `WatchSession` (relayé au navigateur en Server-Sent Events sur `GET /api/v1/sessions/{id}/live`) ;
5. charger-gateway-service → charger-simulator : REST interne, avec la puissance maximale de la borne (`maxPowerKw`) ;
6. charger-simulator → energy-service : **gRPC** client streaming `StreamMeterValues`.

Une session porte le même identifiant (UUID créé par session-service) dans les trois services : voir [contracts/README.md](contracts/README.md).

## Contrats

Tous les contrats sont dans [`contracts/`](contracts/) ; les copies utilisées par les services sont identiques (vérifié par `scripts/check-contracts.sh`, aussi lancé par la CI).

| Contrat | Fichier | Remarques |
|---|---|---|
| REST | `contracts/openapi.yaml` | même fichier que `session-service/src/main/resources/openapi/openapi.yaml` ; `/v3/api-docs` (généré depuis les contrôleurs) décrit les mêmes opérations et codes de réponse (test `OpenApiContractTest`) ; les types TypeScript du frontend en sont générés (`npm run gen:api`) |
| SOAP | `contracts/charger.xsd`, `contracts/charger.wsdl` | XSD écrit en premier ; le WSDL est généré par Spring-WS à partir du XSD (export du WSDL servi sur `/ws/charger.wsdl`) |
| gRPC | `contracts/energy.proto` | package versionné `voltpark.energy.v1` ; original dans `energy-service`, copies dans `session-service` et `charger-simulator` |

### API REST (session-service)

**CRUD par ressource** (sous `/api/v1`, toutes les erreurs en ProblemDetail) :

| | `/drivers` | `/stations` | `/chargers` |
|---|---|---|---|
| **POST** | 201 + `Location` ; 400, 409 (e-mail), 502 | 201 + `Location` ; 400 | 201 + `Location` ; 400, 404 (station), 409 (identifiant), 502 |
| **GET** (liste) | 200 | 200 | 200 |
| **GET** `/{id}` | 200 ; 400, 404 | 200 ; 400, 404 | 200 ; 404 |
| **PATCH** `/{id}` | 200 ; 400, 404, 409 (e-mail ou badge) | 200 ; 400, 404 | 200 ; 400, 404, 409 (statut pendant une session), 502 |
| **DELETE** `/{id}` | 204 ; 404, 409 (charge en cours ou réservation à venir) | 204 ; 404, 409 (a encore des bornes) | 204 ; 404, 409 (session en cours ou réservation à venir), 502 |
| **Autres** | `PATCH /{id}/block`, `/{id}/badge` : 200 ; 400, 404 | `GET /{id}/chargers` : 200 ; 404 | `GET /{id}/live-status` : 200 ; 404 |

- `PUT` n'existe pas (405) : les modifications sont des `PATCH`. Pour une station ou une borne, un champ absent n'est pas modifié ; pour un conducteur, nom et e-mail sont obligatoires.
- Le statut d'une borne se change en `AVAILABLE` ou `OUT_OF_SERVICE` (renvoyé comme `UNAVAILABLE`) ; `OCCUPIED` et `CHARGING` sont gérés par les sessions.
- **Suppression logique** : la ligne est gardée (`deleted`) mais n'est plus visible. Les sessions et factures passées restent consultables et les revenus ne changent pas. Un conducteur supprimé est anonymisé et son e-mail redevient libre ; l'identifiant d'une borne supprimée peut être recréé.
- 502 : la passerelle SOAP est injoignable, l'opération est annulée.

**Autres opérations** :

| Action | Requête | Réponse |
|---|---|---|
| Lister | `GET /api/v1/reservations?driverId=`, `/sessions?driverId=`, `/invoices?driverId=` | 200 |
| Créer une réservation | `POST /api/v1/reservations` | 201 + en-tête `Location` ; 403, 404, 409 (créneau déjà réservé) |
| Bloquer / débloquer un conducteur | `PATCH /api/v1/drivers/{id}/block` avec `{"blocked":true}` ou `{"blocked":false}` | 200 avec l'état du conducteur |
| Activer / désactiver son tag RFID | `PATCH /api/v1/drivers/{id}/badge` avec `{"active":true}` ou `{"active":false}` | 200 avec l'état du tag |
| Annuler une réservation | `DELETE /api/v1/reservations/{id}` | 204 |
| Démarrer une session (charge immédiate, ou avec `reservationId`) | `POST /api/v1/sessions` | 201 `ACTIVE`, ou 201 `PENDING_START` si la passerelle SOAP est injoignable ; 409 si la borne est occupée, hors service ou réservée (`errorCode` `CHARGER_OCCUPIED`, `CHARGER_OUT_OF_SERVICE`, `CHARGER_RESERVED`) ; 403 compte ou badge refusé (voir « Les deux refus ») |
| Nouvel essai d'une session `PENDING_START` | `POST /api/v1/sessions/{id}/start-attempts` | 200 `ACTIVE`, 502 si la passerelle est toujours injoignable |
| Arrêter une session | `PATCH /api/v1/sessions/{id}` `{"status":"STOPPED"}` | 200 (`COMPLETED`, ou `CANCELLED` si jamais démarrée), 409 si déjà arrêtée |
| Suivi en direct | `GET /api/v1/sessions/{id}/live` | flux `text/event-stream` (`progress`, `end`) |
| Facture d'une session, recalcul d'une facture `PENDING_ENERGY` | `GET /api/v1/sessions/{id}/invoice`, `POST /api/v1/invoices/{id}/recalculation` | 200 ; 503 si energy-service est indisponible |

Les tags sont générés côté serveur et actifs dès la création. La référence est séquentielle, complétée par des zéros jusqu'à trois chiffres et vérifiée contre les badges déjà présents (y compris les données historiques). Bloquer un compte ou désactiver son tag empêche ses nouvelles réservations et sessions ; une session déjà en cours n'est pas arrêtée.

Toutes les erreurs sont au format ProblemDetail (RFC 7807, `application/problem+json`), avec un message en français : 400 (validation, avec `invalidParams` par champ), 403 (accès conducteur ou badge refusé), 404, 405, 409 (conflit : e-mail déjà utilisé, créneau déjà réservé, borne occupée, session déjà arrêtée), 502 / 503 (service en aval indisponible), avec `errorCode` pour un refus (conducteur, badge ou borne).

### Console d'administration

L'interface React est servie sur **http://localhost:3001** ; elle utilise `admin-service` (port 8090), qui délègue les opérations à `session-service`. La console comprend les pages routées **Dashboard**, **Conducteurs**, **Stations** et **Facturation**. La page Conducteurs permet de rechercher/filtrer les comptes, de créer un conducteur (sans saisir de tag), de le modifier ou le supprimer, de bloquer/débloquer un compte et d'activer/désactiver son tag RFID dans session-service. La page Stations permet de modifier et supprimer les stations et les bornes. Chaque suppression demande une confirmation ; un refus (409, 502…) affiche le message du ProblemDetail.

| Action d'administration | Requête |
|---|---|
| Vue d'ensemble (conducteurs, stations, sessions, factures et indicateurs) | `GET /api/admin/overview` |
| Créer un conducteur ; le tag est attribué par session-service | `POST /api/admin/drivers` |
| Bloquer / débloquer un conducteur | `PATCH /api/admin/drivers/{id}/block` avec `{"blocked":true}` ou `{"blocked":false}` |
| Activer / désactiver son tag | `PATCH /api/admin/drivers/{id}/badge` avec `{"active":true}` ou `{"active":false}` |
| Modifier / supprimer | `PATCH` et `DELETE` sur `/api/admin/drivers/{id}`, `/stations/{id}`, `/chargers/{id}` |

Les revenus sont regroupés par identifiant de station et affichés avec la ville : deux stations s'appellent « Route Nationale 1 ».

![Gestion des conducteurs](docs/screenshots/admin-crud.png)

*Gestion des conducteurs : bloquer, désactiver le tag, modifier, supprimer.*

admin-service limite chaque appel à session-service (connexion 2 s, lecture 13 s : `ADMIN_CONNECT_TIMEOUT_MS`, `ADMIN_READ_TIMEOUT_MS`) et répond toujours en ProblemDetail : erreur de session-service transmise telle quelle (400, 404, 409, 502…), 503 s'il est injoignable, 504 s'il est trop lent. Les origines CORS viennent de `ADMIN_CORS_ALLOWED_ORIGINS` (par défaut la console, sur `ADMIN_FRONTEND_HOST_PORT`, et `http://localhost:5173`).

> **Sécurité :** l'application de démonstration n'a pas d'authentification. Ne publiez pas la console ni son API sur un réseau accessible avant d'avoir ajouté un mécanisme d'authentification et d'autorisation.

### gRPC (energy-service)

| RPC | Type | Appelé par |
|---|---|---|
| `StreamMeterValues` | client streaming | charger-simulator (une mesure par seconde) |
| `GetSessionEnergy` | unaire | session-service, à l'arrêt (bilan HP / HC) |
| `WatchSession` | server streaming | session-service, pour le suivi en direct |

Codes de statut : `NOT_FOUND` (session inconnue), `INVALID_ARGUMENT` (mesure invalide), `FAILED_PRECONDITION` (mesure qui recule). session-service applique une deadline à chaque appel (`ENERGY_GRPC_DEADLINE_MS`, 2 s).

### SOAP (charger-gateway-service)

| Opération | Appelée par session-service | Remarques |
|---|---|---|
| `RemoteStartTransaction` | au démarrage d'une session | badge connu et actif, borne en service et libre |
| `RemoteStopTransaction` | à l'arrêt | seule la transaction en cours peut être arrêtée |
| `GetChargerStatus` | `GET /chargers/{id}/live-status` | |
| `RegisterBadge` | à la création d'un conducteur | idempotent ; ne réactive pas un badge révoqué |
| `RegisterCharger` | à la création, modification et suppression d'une borne | idempotent ; un champ absent n'est pas modifié ; `active=false` met hors service ou retire la borne |

Une seule opération suffit pour les bornes : supprimer revient à la déclarer avec `active=false` (ses anciennes transactions restent dans `charger-db`). Une borne créée par l'API peut donc charger tout de suite.

SOAP Faults : `CHARGER_NOT_FOUND` (404), `CHARGER_OCCUPIED` (409), `CHARGER_OUT_OF_SERVICE` (409), `BADGE_REFUSED` (403), `TRANSACTION_MISMATCH` (409) ; entre parenthèses, la réponse de session-service.

## Résilience

| Appel | Délai | Nouveaux essais / circuit breaker | Repli |
|---|---|---|---|
| navigateur → api-gateway | 15 s par requête | — | message « Le serveur ne répond pas » |
| api-gateway → session-service | connexion 2 s, réponse 13 s | GET seulement : 2 nouveaux essais ; circuit breaker `sessionService` | 503 ProblemDetail |
| session-service → charger-gateway (SOAP) | connexion 1 s, lecture 3 s | 3 essais (300 puis 600 ms) sur les pannes, jamais sur une SOAP Fault ; circuit breaker | session `PENDING_START`, « Réessayer » |
| session-service → charger-gateway (SOAP `RegisterBadge`, `RegisterCharger`) | connexion 1 s, lecture 3 s | comme ci-dessus (opérations idempotentes) | 502, rien n'est modifié |
| admin-service → session-service | connexion 2 s, lecture 13 s (plus que le pire cas de session-service : 12,9 s) | — | 503 (injoignable) ou 504 (trop lent) |
| session-service → energy-service (gRPC) | deadline 2 s | nouveaux essais sur `UNAVAILABLE` ; circuit breaker `energyService` | facture `PENDING_ENERGY`, « Recalculer » |
| charger-gateway → simulateur | connexion 1 s, lecture 3 s | — | la transaction SOAP est acceptée quand même (erreur journalisée) |

Démonstration : `scripts/demo/failure.ps1` (ou `.sh`) arrête puis relance `charger-gateway-service` et `energy-service` pendant des sessions (voir plus bas).

## Ce qui est réel et ce qui est simulé

- **Réel** : les 14 stations et leurs 28 bornes (position, opérateur, connecteurs, puissance) viennent d'[Open Charge Map](https://openchargemap.org) (fichier `data/stations-tn.json`, voir [data/README.md](data/README.md)), dont 7 aires de l'autoroute A1 Tunis - Sfax.
- **Simulé** : la disponibilité des bornes, les prix (DT/kWh, heures pleines 08:00-20:00 heure de Tunis), l'historique des 7 derniers jours, et les mesures d'énergie. Le simulateur charge entre 40 % et 95 % de la puissance de la borne (jamais au-dessus), en accéléré : **1 seconde réelle = 1 minute de charge** (`SIMULATOR_TIME_FACTOR=60`). L'application l'indique par la pastille « Simulation ×60 » et affiche la durée en temps simulé.
- Il n'y a ni paiement ni authentification : une facture est « Émise », ou « En attente d'énergie » si les mesures manquaient à l'arrêt.

## L'application (frontend)

Parcours : **carte → Charger maintenant → Ma charge → Arrêter → Charge terminée**, avec les réservations et l'historique des factures à côté.

| Accueil | Charger maintenant |
|---|---|
| ![Accueil](docs/screenshots/welcome.png)<br>Présentation et les 5 comptes de démonstration | ![Charger maintenant](docs/screenshots/sheet.png)<br>Borne, prix et badge avant le démarrage |
| ![Badge refusé par la borne](docs/screenshots/sheet-revoked.png)<br>**Badge refusé** : Sami Riahi, SOAP Fault `BADGE_REFUSED` | ![Démarrage en attente](docs/screenshots/sheet-pending.png)<br>**Démarrage en attente** : passerelle SOAP arrêtée, « Réessayer » |
| ![Carte pendant une charge](docs/screenshots/carte-live.png)<br>**Carte** pendant une charge | ![Réservations](docs/screenshots/reservations.png)<br>**Réservations** : créer, démarrer, annuler |
| ![Historique](docs/screenshots/historique.png)<br>**Historique** des sessions | ![Factures](docs/screenshots/factures.png)<br>**Factures** émises |

<img src="docs/screenshots/welcome-mobile.png" alt="Accueil sur téléphone" width="260"><br>Les comptes de démonstration sur téléphone

- **Carte** : « Prochaine étape », filtres (Toutes, Autoroute A1, Grand Tunis, Sfax), épingles par état (éclair = libre, horloge = occupée, croix = hors service), fiche de la station (compteurs de bornes, prix HP / HC, « Charger maintenant », « Réserver pour plus tard »). Sans accès aux tuiles, la carte est remplacée par la liste des stations.
- **Charger maintenant** : borne, puissance, connecteur, prix, badge, puis « Démarrer la charge ». Badge refusé, borne occupée ou réservée, démarrage en attente : une ligne d'état avec l'action suivante (changer de compte ou de badge, choisir une autre borne, réessayer).
- **Ma charge** : anneau de batterie, puissance, énergie, durée, courbe de puissance en direct (SSE), « Arrêter la charge » avec confirmation.
- **Charge terminée** : énergie, durée, HP (kWh × prix), HC (kWh × prix), frais d'occupation et total, exactement les montants calculés par session-service ; la ligne de l'historique montre le même montant.
- **Réservations**, **Historique et factures** (onglets Sessions / Factures), **Paramètres**.

Toutes les couleurs et tailles sont des variables CSS (`frontend/src/styles/theme.css`) ; les illustrations sont dessinées en SVG dans le code ; police Inter installée avec le projet.

## Tests

| Suite | Commande (dans le dossier du service) | Tests | Contenu |
|---|---|---|---|
| session-service | `mvn test` | 72 | CRUD, tarification, réservations, client SOAP (résilience), client gRPC, intégration REST (MockMvc), contrat OpenAPI |
| charger-gateway-service | `mvn test` | 20 | intégration SOAP (MockWebServiceClient), badges stricts, `RegisterBadge`, `RegisterCharger`, transactions, données des bornes |
| energy-service | `mvn test` | 13 | heures pleines / creuses, validation des mesures, intégration gRPC (serveur en mémoire) |
| api-gateway | `mvn test` | 15 | routes, `X-Request-Id`, en-têtes `X-Forwarded-*`, CORS, retry des GET seulement, fallback 503, flux SSE sans délai global |
| charger-simulator | `mvn test` | 9 | profil de charge (puissance de la borne), API start/stop, flux gRPC |
| admin-service | `mvn test` | 12 | API d'administration (MockMvc) avec un faux session-service : agrégation, modification, suppression, erreurs, délais, CORS |
| frontend | `npm ci && npm test` | 51 | Vitest + Testing Library (parcours, panneau, récapitulatif, historique, client HTTP) |
| admin-frontend | `npm ci && npm test && npm run build` | 13 | Vitest + Testing Library (conducteurs, stations, facturation), vérification TypeScript et build Vite |
| Postman | voir ci-dessous | 77 requêtes, 160 vérifications | toute l'API REST et SOAP sur la stack démarrée |

**Postman** : importer `postman/VoltPark.postman_collection.json` et `postman/VoltPark.postman_environment.json`, puis lancer la collection dans l'ordre (dossiers Drivers, Stations, Chargers, Reservations, Sessions, Invoices, Errors, SOAP, Cleanup). Sans Postman, avec newman (stack démarrée) :

```bash
docker run --rm -v "$PWD/postman:/etc/newman" --add-host=host.docker.internal:host-gateway postman/newman \
  run VoltPark.postman_collection.json -e VoltPark.postman_environment.json \
  --env-var baseUrl=http://host.docker.internal:8080/api/v1 \
  --env-var soapUrl=http://host.docker.internal:8082/ws
```

`host.docker.internal` remplace `localhost` vu du conteneur ; adapter `8080` si `GATEWAY_HOST_PORT` est changé.

Sans Maven ni Java installés, par exemple :

```bash
docker run --rm -v "$PWD/session-service:/app" -w /app maven:3.9-eclipse-temurin-17 mvn -q test
```

Développement local : Java 17, Maven 3.9, Node 22. Le frontend se lance avec `cd frontend && npm ci && npm run dev` (http://localhost:5173, API sur `VITE_API_BASE_URL`, par défaut `/api/v1`, transmis à http://localhost:8080 par le serveur de développement).
La console d'administration se lance avec `cd admin-frontend && npm ci && npm run dev` ; ses tests et son build se vérifient avec `npm test` et `npm run build`.

**Intégration continue** (`.github/workflows/ci.yml`, à chaque push et pull request vers `main`) : `mvn -B verify` pour chaque service Java, `npm test` et `npm run build` pour le frontend et la console d'administration, puis vérification des contrats, démarrage de toute la stack et parcours `scripts/demo/full-flow.sh` de bout en bout et appel de la console d'administration.

## Scripts

La stack doit être démarrée. Chaque script existe en `.sh` et en `.ps1`.

**Démonstration** (`scripts/demo/`, uniquement via la gateway, comme le frontend ; URL lue dans `GATEWAY_URL`, sinon `http://localhost:<GATEWAY_HOST_PORT>`) :

- `full-flow` : conducteur `TAG-002`, réservation de la borne `CP-460375-1`, démarrage (SOAP), suivi en direct 15 s (SSE / gRPC), arrêt, facture, réservation terminée. Exemple : `./scripts/demo/full-flow.sh` ou `.\scripts\demo\full-flow.ps1 -LiveSeconds 15`.
- `failure` : A. les deux refus : compte bloqué (403 `DRIVER_BLOCKED`, aucune demande SOAP) et badge révoqué (SOAP Fault `BADGE_REFUSED` → 403, jamais réessayé, circuit fermé) ; B. `charger-gateway-service` arrêté (session `PENDING_START`, nouvel essai 502, puis 200 après redémarrage) ; C. `energy-service` arrêté à l'arrêt d'une session (facture `PENDING_ENERGY`, recalcul 503 puis 200). Il utilise `docker stop` / `docker start`.

**gRPC** (`scripts/grpc/`, avec l'image `fullstorydev/grpcurl` sur le réseau Docker, sans installer grpcurl) : `list-services`, `get-session-energy [session_id]`, `watch-session [session_id] [durée]`, `not-found` (réponse attendue `NotFound`). Avec grpcurl installé : `grpcurl -plaintext localhost:9090 list`.

**Contrats** : `scripts/check-contracts.sh` vérifie que toutes les copies (OpenAPI, XSD, proto, données des stations) sont identiques.

**Données** (`scripts/data/`) : régénération de `stations-tn.json` depuis Open Charge Map (voir [data/README.md](data/README.md)).

## Configuration

Toute la configuration passe par des variables d'environnement, lues dans `.env` (modèle commenté : [`.env.example`](.env.example)) : ports publiés (`ADMIN_FRONTEND_HOST_PORT`, `ADMIN_SERVICE_HOST_PORT` inclus), bases, adresses entre services, délais, tarification, simulateur. Les services écrivent leurs logs sur la sortie standard (`docker compose logs -f <service>`), gardent leurs données dans leur base PostgreSQL (seuls les flux en direct et les sessions simulées en cours vivent en mémoire), se trouvent par le DNS de Docker Compose et exposent `/actuator/health`.

## Dépannage

- **Un port est déjà pris** (`Bind for 0.0.0.0:8080 failed`) : changer le port concerné dans `.env` (`GATEWAY_HOST_PORT=18080`, par exemple), puis `docker compose up -d --build --wait`. Le frontend et le CORS suivent automatiquement ; les scripts de démonstration lisent `GATEWAY_HOST_PORT` dans `.env`.
- **« Impossible de joindre le serveur »** dans l'application : vérifier `docker compose ps` (tous `healthy`) ; si `VITE_API_BASE_URL` a été défini dans `.env`, il doit pointer vers le port de la gateway.
- **Repartir de zéro** (données de démonstration, ou base créée par une ancienne version) : `docker compose down -v` puis `docker compose up -d --build --wait`. C'est nécessaire si des conducteurs ont été créés avant l'enregistrement des badges (`RegisterBadge`) : leurs badges ne sont pas connus des bornes. De même pour les bornes créées par l'API avant `RegisterCharger`. Hibernate (`ddl-auto: update`) n'élargit pas les contraintes des colonnes de statut d'une base existante.
- **La carte est grise ou remplacée par une liste** : pas d'accès aux tuiles Esri (Internet) ; le reste de l'application fonctionne.
- **Logs d'un service** : `docker compose logs -f session-service` (chaque requête de la gateway porte un `X-Request-Id`, affiché aussi dans les messages d'erreur de l'application : « Réf. … »).
- **Docker Desktop renvoie une erreur 500 sur `/_ping` ou Compose ne joint pas le daemon (Linux)** : redémarrer le service utilisateur avec `systemctl --user restart docker-desktop`, attendre que Docker soit prêt, puis vérifier `docker --context desktop-linux info`. Relancer ensuite Compose, par exemple `docker --context desktop-linux compose -p voltpark up -d --build --wait`. Un redémarrage du service ne supprime pas les volumes de données.

## Données, licences et attributions

- Stations et bornes : [Open Charge Map](https://openchargemap.org), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), attribution affichée sur la carte.
- Fond de carte : Esri World Light Gray Canvas (« Tiles © Esri — Esri, HERE, Garmin, OpenStreetMap contributors »), modifiable au build avec `VITE_MAP_TILES_URL` et `VITE_MAP_TILES_ATTRIBUTION`.
- Tracé de l'A1 (`data/a1-path.json`) : tracé approximatif saisi pour le projet.
- Police Inter (SIL Open Font License), icônes lucide (licence ISC), carte Leaflet (BSD-2).

## Équipe

| Membre | Responsabilités |
|---|---|
| **Dhia** | gRPC (energy-service, `energy.proto`, clients gRPC), charger-simulator, api-gateway, frontend, Docker Compose et CI |
| **Rafaa** | REST (session-service, `openapi.yaml`, tarification, réservations), SOAP (charger-gateway-service, `charger.xsd`), appel REST → SOAP et sa résilience |

Branches par fonctionnalité, intégration dans `main` par pull request, messages de commit conventionnels (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
