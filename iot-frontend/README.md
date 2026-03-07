# IoT UNICAM Dashboard - Frontend

React frontend for the IoT UNICAM Dashboard diploma thesis.

## Tech stack

- React 18
- Vite
- Axios (API calls)
- Recharts (charts)

## Setup

```bash
cd iot-frontend
npm install
```

## Run

Ensure the backend is running on `http://localhost:7070 (REST), ws://localhost:8080 (WebSocket)`, then:

```bash
npm run dev
```

Open http://localhost:3000

## Features

- **Sidebar**: Tree hierarchy (Building > Floor > Room > Device). Click Floor, Room, or Device to update the main content.
- **Dashboard**: 2D map placeholder (uses `mapUrl` from selected floor), Temperature / CO₂ / Humidity charts (Recharts).
- Data fetched from `http://localhost:7070 (REST), ws://localhost:8080 (WebSocket)/api/hierarchy` on mount.
