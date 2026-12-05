# R13 — Patrimoine et occupation des salles

Module **Maintenance & Calendar** du Hackathon CDC R13 — Université Badji Mokhtar Annaba.

> تحديث وحدة Maintenance & Calendar — الـ module R13 du PUI v6.0 (CDC)

## Objectif du module

Fournir au rectorat une **vue fiable** de ses locaux et de leur occupation :
référentiel des espaces, attribution des salles, réservations sans conflit,
suivi de la maintenance avec délais et escalade, et une **API commune** utilisée
par l'emploi du temps (R2) et les manifestations (R6).

## Structure du projet

```
server.js                  # point d'entrée Express
src/lib/store.js           # persistance (JSON local | Supabase) + journal/notifs
src/lib/rules.js           # regles metier (RG-01 a RG-16 helpers)
src/lib/supabase.js        # client Supabase
src/routes/api.js          # API REST /api/v1
data/store.json            # etat local de demo (fallback)
supabase/schema.sql        # schema Supabase (table app_state)
frontend/                  # React + Vite
  src/api.js               # client API (VITE_API_BASE)
  src/i18n.js              # FR / EN / AR
  src/data.js              # salles, parametres, regles UI
  src/components/          # Login, Dashboard, Rooms, Assignments, Bookings, Calendar, Maintenance, ui
  src/App.jsx              # composition + portail
```

## Installation

```bash
npm install
cp .env.example .env        # puis renseigner SUPABASE_URL / cles
npm start                   # API sur http://localhost:4004
```

## Base de donnees

- `supabase/schema.sql` : creation de la table `app_state` (payload JSONB).
- `.env` : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PORT`.

## API (prefixe /api/v1)

- `GET /health`
- `POST /clock/advance` — avance l'horloge de demo
- `GET /salles`, `GET /salles/:id`, `POST /salles`, `PATCH /salles/:id`
- `GET /salles/:id/inventory`
- `GET /calendar`, `GET /calendar/stream` (SSE), `POST /calendar/broadcast`
- `GET /availability?salleId=&start=&end=&usage=&effectif=`
- `POST /reservations`, `POST /reservations/:id/usage`, `POST /reservations/:id/cancel`
- `GET /occupancy/stats`
- `POST /maintenance/tickets`, `PATCH /maintenance/tickets/:id`, `GET /maintenance/tickets`
- `GET /notifications`, `GET /journal`
- `GET|PUT /attributions`

## Tests

```bash
npm test
```

Module Maintenance & Calendar — tous les tests passent.
