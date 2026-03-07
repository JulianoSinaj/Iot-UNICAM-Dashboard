# Deep Clean Summary — IoT UNICAM Dashboard

**Note:** This project uses Java (Javalin), React, and MongoDB. No JavaFX or SQL files are present.

## Files deleted

### Unused assets (orphan / CRA leftovers)
| File | Reason |
|------|--------|
| `iot-frontend/public/manifest.json` | PWA manifest; `index.html` does not reference it |
| `iot-frontend/public/logo192.png` | Used only by manifest |
| `iot-frontend/public/logo512.png` | Used only by manifest |
| `iot-frontend/public/favicon.ico` | Not linked in `index.html` |

**All above files have been deleted.**

---

## Code-level cleanups applied

### Dead code removed
- **Dashboard.jsx**: `generateTimeSeries()` — defined but never called
- **MongoDBManager.java**: `printSensorLogsSummary1()` and `main()` — debug-only entry point

### Console / debug output removed
- **Dashboard.jsx**: `console.warn` (WebSocket parse/error handlers)
- **MqttSubscriber.java**: All `System.out.println` and `System.err.println`
- **DataWebSocketServer.java**: All `System.out.println` and `System.err.println`
- **Main.java**: All `System.out.println` and `System.err.println`
- **MongoDBManager.java**: `System.err.println` in `saveSensorData`

### Comments trimmed
- Inline or informal comments removed where redundant
- JavaDoc / JSDoc and descriptive documentation retained

### Unused imports
- Checked; none found

---

## Files kept (required)
- All `public/assets/images/**` — used by Dashboard and LoginPage
- `public/unicam-logo-mobile.svg` — used by LoginPage, AdminPage, Dashboard
- `public/assets/unicam-iot-device-logo.png` — used by Dashboard
- `public/robots.txt` — standard SEO file
