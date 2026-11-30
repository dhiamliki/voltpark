FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# installation reproductible, exactement les versions de package-lock.json
RUN npm ci --no-audit --no-fund
COPY . .
# URL de l'API (gateway) vue par le navigateur, figee au moment du build
ARG VITE_API_BASE_URL=http://localhost:8080/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
# acceleration du simulateur de bornes (SIMULATOR_TIME_FACTOR), pour afficher la duree en temps simule
ARG VITE_SIMULATION_FACTOR=60
ENV VITE_SIMULATION_FACTOR=$VITE_SIMULATION_FACTOR
# fond de carte (vide : Esri World Light Gray et son attribution)
ARG VITE_MAP_TILES_URL=
ENV VITE_MAP_TILES_URL=$VITE_MAP_TILES_URL
ARG VITE_MAP_TILES_ATTRIBUTION=
ENV VITE_MAP_TILES_ATTRIBUTION=$VITE_MAP_TILES_ATTRIBUTION
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 3000
