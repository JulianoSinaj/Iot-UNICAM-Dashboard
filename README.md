# IoT UNICAM Dashboard — Documentazione Tecnica

**Sistema di monitoraggio ambientale in tempo reale per l'Università di Camerino**

---

## 1. Panoramica del Progetto

### 1.1 Descrizione del Sistema

L'**IoT UNICAM Dashboard** è una piattaforma software per il monitoraggio in tempo reale di parametri ambientali (temperatura, umidità, CO₂, illuminazione) all'interno degli edifici dell'Università di Camerino (UNICAM). Il sistema acquisisce dati da sensori IoT distribuiti nelle aule e negli uffici, li memorizza in un database, e li visualizza tramite un'interfaccia web interattiva organizzata secondo la gerarchia fisica: edificio → piano → stanza → dispositivo.

### 1.2 Problema Risolto

L'università necessita di monitorare la qualità dell'aria e le condizioni ambientali per garantire il comfort degli studenti e del personale, ottimizzare i consumi energetici e conformarsi alle normative. I dati provenienti da sensori distribuiti devono essere raccolti, aggregati e visualizzati in modo centralizzato e intuitivo.

### 1.3 Obiettivi del Progetto

1. **Acquisizione dati MQTT** — Connessione a un broker MQTT esterno per ricevere in tempo reale i dati dei sensori ambientali.
2. **Persistenza storica** — Archiviazione dei dati su MongoDB per analisi storiche e grafici temporali.
3. **Visualizzazione real-time** — Aggiornamento live tramite WebSocket senza polling.
4. **Interfaccia gerarchica** — Navigazione per edificio, piano, stanza e sensore con grafici contestuali.
5. **Gestione configurazione** — Pannello Admin per importare/sostituire la gerarchia (polo, piano, stanza, sensore) via file JSON.

---

## 2. Architettura del Sistema

### 2.1 Panoramica Architetturale

Il sistema adotta un'architettura client-server con backend Java e frontend React. La comunicazione MQTT avviene tra broker esterno e backend; il backend espone API REST per i dati storici e la gerarchia, e un server WebSocket per lo streaming real-time verso il frontend.

```
┌─────────────────────┐
│   MQTT Broker       │  ← Sensori pubblicano su /sensors/{deviceId}/data
│   (esterno)         │
└──────────┬──────────┘
           │ /sensors/#
           ▼
┌─────────────────────┐     ┌──────────────────────┐
│   MqttSubscriber    │────►│  MongoDBManager      │  unicam_iot.sensor_logs
│   (backend Java)    │     │  (persistenza dati)  │
└──────────┬──────────┘     └──────────────────────┘
           │
           ▼
┌─────────────────────┐     ┌──────────────────────┐
│ DataWebSocketServer │     │  MongoDBClient       │  iot_unicam_dashboard.universities
│ (broadcast ws:8080) │     │  (gerarchia)         │
└──────────┬──────────┘     └──────────┬───────────┘
           │                           │
           ▼                           │
┌─────────────────────┐                │
│   React Frontend    │◄───────────────┘
│   (localhost:3000)  │     Javalin REST (7070)
└─────────────────────┘
```

### 2.2 Interazione tra Componenti

1. **Broker MQTT → MqttSubscriber**: Il backend si connette al broker via WebSocket MQTT (`wss://`), si sottoscrive al pattern `/sensors/#` e riceve i messaggi JSON.
2. **MqttSubscriber → MongoDBManager**: Ogni messaggio valido viene parsato in `SensorData` e salvato nella collection `sensor_logs`.
3. **MqttSubscriber → DataWebSocketServer**: Lo stesso payload JSON viene trasmesso a tutti i client WebSocket connessi.
4. **Frontend → Javalin REST**: Il frontend effettua richieste GET per gerarchia (`/api/hierarchy`) e storico (`/api/history/{deviceId}`).
5. **Frontend → DataWebSocketServer**: Connessione WebSocket per aggiornamenti live sui grafici.

### 2.3 Workflow End-to-End

1. I sensori fisici inviano dati al broker MQTT sui topic `/sensors/{deviceId}/data` o `/sensors/{deviceId}/buffered`.
2. `MqttSubscriber` riceve il messaggio, lo deserializza in `SensorData`, lo persiste tramite `MongoDBManager` e lo inoltra via WebSocket.
3. Il frontend carica la gerarchia da `/api/hierarchy` e, in base alla selezione dell'utente, richiede lo storico da `/api/history/{deviceId}`.
4. Quando arriva un messaggio WebSocket, il componente `Dashboard` filtra per `deviceId` in base alla selezione corrente e aggiorna i grafici.

---

## 3. Tecnologie Utilizzate

| Categoria | Tecnologia | Versione | Motivazione |
|-----------|------------|----------|-------------|
| **Backend** | Java | 17 | Supporto LTS, esecuzione stabile. |
| **Build** | Maven | — | Gestione dipendenze e lifecycle standard. |
| **API REST** | Javalin | 6.0.0 | Framework leggero, senza Spring, adatto a progetti snelli. |
| **Database** | MongoDB | 5.x (driver sync) | Modello documentale flessibile, adatto a dati semi-strutturati e time-series. |
| **Messaggistica** | Eclipse Paho MQTT | 1.2.5 | Client MQTT robusto con supporto WebSocket. |
| **Realtime** | Java-WebSocket | 1.5.6 | Server WebSocket per broadcast ai client. |
| **JSON** | Gson / Jackson | 2.11.0 / 2.16.1 | Gson per REST, Jackson per deserializzazione MQTT (annotazioni `@JsonProperty`). |
| **Frontend** | React | 18.2.0 | UI reattiva e componenti riutilizzabili. |
| **Build Frontend** | Vite | 7.3.1 | Build veloce e HMR per sviluppo. |
| **Grafici** | Recharts | 2.15.4 | Grafici lineari responsive. |
| **HTTP Client** | Axios | 1.13.5 | Richieste HTTP tipizzate. |
| **Icone** | Lucide React | 0.575.0 | Icone leggere e coerenti. |

---

## 4. Integrazione MQTT

### 4.1 Configurazione Broker

- **URL**: `wss://93-38-124-77.ip70.fastwebnet.it:443/mqtt`
- **Username**: `bigdata`
- **Password**: `Un0$retr!val££43`
- **Client ID**: `iot-unicam-dashboard-{timestamp}` (univoco per sessione)
- **Clean Session**: `true` — nessuna sessione persistita tra riconnessioni
- **Automatic Reconnect**: attivato con `maxReconnectDelay` 10 s

### 4.2 Struttura dei Topic

| Pattern | Descrizione |
|---------|-------------|
| `/sensors/#` | Sottoscrizione generica; copre tutti i topic sotto `/sensors/`. |
| `/sensors/{deviceId}/data` | Messaggi live provenienti dai sensori in tempo reale. |
| `/sensors/{deviceId}/buffered` | Messaggi bufferizzati (es. recupero dati offline). |

**Esempi**: `/sensors/LA1-01/data`, `/sensors/B1-01/buffered`.

### 4.3 Formato Messaggio

```json
{
  "device_id": "LA1-01",
  "collected_at": 1709827200000,
  "temperature": 22.5,
  "humidity": 45.2,
  "light": 320.0,
  "co2": 450.0,
  "tvoc": 120.0,
  "eco2": 455.0
}
```

- `device_id`: identificativo univoco del sensore (deve corrispondere agli ID nella gerarchia).
- `collected_at`: timestamp Unix in millisecondi (o secondi; il backend normalizza).
- `temperature`, `humidity`, `light`, `co2`, `tvoc`, `eco2`: valori numerici opzionali.

### 4.4 Logica di Pubblicazione/Sottoscrizione

- **Dispositivi**: i sensori fisici **pubblicano** sui topic `/sensors/{deviceId}/data` o `/buffered`.
- **Backend**: `MqttSubscriber` **si sottoscrive** al pattern `/sensors/#` e riceve tutti i messaggi. Sono processati solo quelli il cui topic termina con `/data` o `/buffered`.
- Il flag `is_buffered` viene impostato in base al suffisso del topic e salvato in MongoDB.

### 4.5 Riconnessione

In caso di perdita di connessione, `MqttSubscriber` avvia un thread di riconnessione con backoff esponenziale: ritardo iniziale 1,5 s, raddoppio fino a massimo 10 s, finché la connessione non viene ristabilita.

---

## 5. Componenti Principali del Sistema

### 5.1 Backend (iot-backend)

| Componente | Responsabilità |
|------------|----------------|
| **Main** | Entry point; crea Javalin, configura CORS, registra route REST, avvia WebSocket e MQTT dopo `serverStarted`. |
| **MongoDBClient** | Singleton per la gerarchia (DB `iot_unicam_dashboard`, collection `universities`). CRUD sulla struttura University/Building/Floor/Room/Device. |
| **MongoDBManager** | Singleton per i dati sensore (DB `unicam_iot`, collection `sensor_logs`). Salvataggio e query storico per `device_id`. |
| **MqttSubscriber** | Client MQTT; implementa `MqttCallback`, parsing JSON, persistenza e broadcast WebSocket. |
| **DataWebSocketServer** | Estende `WebSocketServer`; espone `broadcast(String)` per inviare a tutti i client connessi. |

### 5.2 Frontend (iot-frontend)

| Componente | Responsabilità |
|------------|----------------|
| **App** | Routing logico (Login → Admin o Viewer), caricamento gerarchia, gestione errori, render condizionale Sidebar + Dashboard. |
| **LoginPage** | Form login con selezione ruolo (Admin/Viewer); autenticazione solo lato client. |
| **AdminPage** | Drag & drop file JSON, validazione, preview tabellare, salvataggio gerarchia, reset sistema. |
| **Sidebar** | Albero gerarchico espandibile (University → Building → Floor → Room → Device); selezione e callback `onSelect`. |
| **Dashboard** | Grafici temporali (temperatura, CO₂, umidità, luce), immagini edificio/piano/stanza, WebSocket per aggiornamenti live. |
| **api.js** | Wrapper Axios per `hierarchyApi`, `historyApi`, `adminApi`. |

---

## 6. Struttura delle Classi e Classi Chiave

### 6.1 Modelli Backend

| Classe | Campi principali | Ruolo |
|--------|------------------|-------|
| **University** | `name`, `List<Building> buildings` | Radice della gerarchia. |
| **Building** | `name`, `List<Floor> floors` | Edificio (es. Polo A/B Informatica). |
| **Floor** | `floorNumber`, `mapUrl`, `List<Room> rooms` | Piano con URL mappa e stanze. |
| **Room** | `name`, `List<Device> devices` | Stanza con dispositivi. |
| **Device** | `id`, `type`, `mqttTopic` | Sensore; `id` usato per filtro e query storico. |
| **SensorData** | `deviceId`, `collectedAt`, `temperature`, `humidity`, `light`, `co2`, `tvoc`, `eco2` | DTO per payload MQTT; annotazioni Jackson `@JsonProperty`, `@JsonIgnoreProperties`. |

### 6.2 Relazioni tra Classi

```
University 1──* Building 1──* Floor 1──* Room 1──* Device
                                                      │
                                                      ▼ device_id
                                              sensor_logs (MongoDB)
```

### 6.3 Metodi Significativi

| Classe | Metodo | Funzione |
|--------|--------|----------|
| **MongoDBClient** | `findUniversity()` | Legge la gerarchia corrente. |
| **MongoDBClient** | `replaceHierarchy(University)` | Sostituisce l'intera gerarchia. |
| **MongoDBClient** | `insertSampleUniversity()` | Inserisce la gerarchia campione UNICAM. |
| **MongoDBManager** | `saveSensorData(SensorData, boolean)` | Salva un record in `sensor_logs` con normalizzazione timestamp. |
| **MongoDBManager** | `getHistoryByDeviceId(String, Instant)` | Restituisce fino a 2000 documenti ordinati per `collected_at`. |
| **MqttSubscriber** | `messageArrived(String, MqttMessage)` | Entry point per messaggi MQTT; parsing, persistenza, broadcast. |
| **MqttSubscriber** | `connectionLost(Throwable)` | Avvia riconnessione con backoff. |
| **DataWebSocketServer** | `broadcast(String)` | Invia il payload a tutti i client WebSocket. |

---

## 7. Dettagli Implementativi

### 7.1 Sequenza di Avvio Backend

1. Avvio Javalin su porta 7070.
2. `MongoDBClient.getInstance()`; `insertSampleUniversity()` (seed gerarchia).
3. Registrazione route REST: `/`, `/api/hierarchy`, `/api/history/{deviceId}`, `/api/admin/hierarchy`, `/api/admin/reset`.
4. Listener `serverStarted`: avvio `DataWebSocketServer(8080)`, creazione e connessione `MqttSubscriber`.

### 7.2 Calcolo Intervallo Storico

L'endpoint `/api/history/{deviceId}?range=30m|1h|3h|6h|12h|24h` calcola `Instant startTime` tramite `Instant.now().minus(minutes, ChronoUnit.MINUTES)`. Suffissi supportati: `m` (minuti), `h` (ore).

### 7.3 Aggregazione Multi-Sensore (Frontend)

Quando la selezione include più dispositivi (stanza, piano, edificio), il frontend:
- effettua `Promise.all(deviceIds.map(id => historyApi.fetchHistory(id, range)))`;
- usa `mergeHistoryToChartData`: raggruppa per bucket temporale (1 minuto), calcola la media per bucket;
- per i dati WebSocket live: mantiene `lastKnownByDeviceRef`, calcola la media tra i valori aggiornati e la inserisce nel grafico.

### 7.4 Mapping Stanza ↔ device_id

Per alcuni ID non standard (es. `StanzaCulmone`, `LB1-01`) è definita una mappa `DEVICE_ID_TO_ROOM` in `Dashboard.jsx`. Per gli altri, `getRoomFromDeviceId` rimuove il suffisso numerico (es. `LA1-01` → `LA1`).

---

## 8. Flusso Dati e Operatività

### 8.1 Dati in Ingresso

1. **MQTT**: messaggi JSON su `/sensors/{deviceId}/data` o `/buffered`.
2. **REST**: GET `/api/hierarchy`, GET `/api/history/{deviceId}`, POST `/api/admin/hierarchy`, POST `/api/admin/reset`.

### 8.2 Elaborazione

1. **MqttSubscriber** → parsing Jackson → `SensorData`.
2. **MongoDBManager** → normalizzazione timestamp (ms vs s), creazione `Document`, `insertOne`.
3. **DataWebSocketServer** → `broadcast(payload)` (payload grezzo JSON).

### 8.3 Output verso Frontend

- **REST**: gerarchia JSON, array di record storico con `collected_at` in ISO string.
- **WebSocket**: stesso JSON ricevuto da MQTT, inviato a tutti i client.

### 8.4 Formato Risposta Storico

```json
[
  {
    "device_id": "LA1-01",
    "collected_at": "2024-03-07T12:00:00.000Z",
    "temperature": 22.5,
    "humidity": 45.2,
    "light": 320.0,
    "co2": 450.0,
    "eco2": 455.0,
    "is_buffered": false
  }
]
```

---

## 9. Configurazione del Sistema

### 9.1 Parametri Backend (hardcoded)

| Parametro | Valore |
|-----------|--------|
| Javalin port | 7070 |
| WebSocket port | 8080 |
| MongoDB hierarchy | `mongodb://localhost:27017`, DB `iot_unicam_dashboard`, coll. `universities` |
| MongoDB sensor data | `mongodb://localhost:27017`, DB `unicam_iot`, coll. `sensor_logs` |
| CORS allowHost | `http://localhost:3000` |

### 9.2 Parametri Frontend

| Parametro | Valore |
|-----------|--------|
| Vite dev server | porta 3000 |
| API base | `http://localhost:7070` |
| WebSocket URL | `ws://localhost:8080` |
| Basic Auth | `Basic a:a` (inviato ma non validato dal backend) |

### 9.3 Servizi Richiesti

- **MongoDB**: in esecuzione su `localhost:27017`.
- **MQTT Broker**: raggiungibile su `wss://93-38-124-77.ip70.fastwebnet.it:443/mqtt` con credenziali configurate.

---

## 10. Esecuzione e Deployment

### 10.1 Build Backend

```bash
cd iot-backend
mvn clean compile
```

### 10.2 Avvio Backend

```bash
mvn -q exec:java -Dexec.mainClass="it.unicam.iot.Main"
```

Oppure eseguire la classe `it.unicam.iot.Main` dall'IDE.

Output atteso:
- `Javalin REST API started on port 7070`
- `DataWebSocketServer started on port 8080`
- `MQTT Subscriber connected. Subscribed to: /sensors/#`

### 10.3 Build e Avvio Frontend

```bash
cd iot-frontend
npm install
npm run dev
```

- `npm run build` → build di produzione in `dist/`
- `npm run preview` → anteprima build di produzione

### 10.4 Deployment

Per un deployment in produzione:
1. Configurare variabili d'ambiente per MongoDB, MQTT e URL API/WebSocket.
2. Eseguire il backend come servizio (systemd, Docker, ecc.).
3. Servire il frontend tramite nginx/Apache (file statici da `dist/`) o CDN.
4. Configurare reverse proxy per API (7070) e WebSocket (8080) se necessario.

---

## 11. Gestione e Monitoraggio

### 11.1 Logging

- **Backend**: output su stdout/stderr (`System.out`, `System.err`) per connessioni MQTT/WebSocket, errori di parsing, errori di persistenza.
- **Frontend**: `console.warn` per errori WebSocket e parse JSON.

### 11.2 Debugging

- Verificare connessione MongoDB: `MongoDBManager.getInstance().printSensorLogsSummary1()` (main di test).
- Verificare endpoint REST: `curl http://localhost:7070/api/hierarchy`, `curl "http://localhost:7070/api/history/LA1-01?range=30m"`.
- Verificare WebSocket: strumenti come `wscat` su `ws://localhost:8080`.

### 11.3 Indici MongoDB (raccomandati)

Per ottimizzare le query storico:
```javascript
db.sensor_logs.createIndex({ device_id: 1, collected_at: 1 })
```

---

## 12. Struttura del Progetto

```
IoT UNICAM Dashboard/
├── .vscode/
│   └── settings.json
├── iot-backend/
│   ├── pom.xml
│   └── src/main/java/it/unicam/iot/
│       ├── Main.java
│       ├── MongoDBClient.java
│       ├── mqtt/
│       │   └── MqttSubscriber.java
│       ├── persistence/
│       │   └── MongoDBManager.java
│       ├── websocket/
│       │   └── DataWebSocketServer.java
│       └── models/
│           ├── University.java
│           ├── Building.java
│           ├── Floor.java
│           ├── Room.java
│           ├── Device.java
│           └── SensorData.java
├── iot-frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── public/
│   │   ├── manifest.json
│   │   ├── robots.txt
│   │   ├── unicam-logo-mobile.svg
│   │   └── assets/images/
│   │       ├── polo-a/           # Immagini Polo A
│   │       └── polo-b/           # Immagini Polo B
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/
│       │   └── api.js
│       ├── components/
│       │   ├── LoginPage.jsx
│       │   ├── AdminPage.jsx
│       │   ├── Sidebar.jsx
│       │   └── Dashboard.jsx
│       └── utils/
│           └── floorLabels.js
└── README.md
```

### 12.1 Ruolo delle Cartelle Principali

| Cartella | Ruolo |
|----------|-------|
| `iot-backend/` | Backend Java: API REST, MQTT, WebSocket, MongoDB. |
| `iot-frontend/` | Applicazione React/Vite per UI. |
| `iot-frontend/public/assets/images/` | Immagini edifici, piani e stanze. |
| `iot-frontend/src/api/` | Client HTTP verso backend. |
| `iot-frontend/src/components/` | Componenti React (Login, Admin, Sidebar, Dashboard). |
| `iot-frontend/src/utils/` | Helper (etichette piani, ecc.). |

---

## 13. Decisioni di Progetto

### 13.1 Backend senza Spring

**Scelta**: Javalin puro invece di Spring Boot.  
**Motivo**: ridurre la complessità e le dipendenze per un progetto universitario; Javalin offre un'API minimale e configurazione esplicita.

### 13.2 Doppio Database MongoDB

**Scelta**: `MongoDBClient` per la gerarchia e `MongoDBManager` per i dati sensore, su database e collection separati.  
**Motivo**: separare dati strutturati (gerarchia) da time-series (sensor_logs); semplifica backup e scaling selettivo.

### 13.3 WebSocket per Real-Time

**Scelta**: WebSocket dedicato invece di Server-Sent Events o long polling.  
**Motivo**: comunicazione bidirezionale (anche se attualmente il server invia solo), bassa latenza e supporto nativo nei browser.

### 13.4 Autenticazione Solo Lato Client

**Scelta**: Login UI senza validazione lato backend.  
**Motivo**: semplificazione per scopi didattici; in produzione andrebbe implementata autenticazione JWT o session-based.

### 13.5 Aggregazione per Minuto nei Grafici Multi-Sensore

**Scelta**: bucket da 1 minuto con media per evitare sovrapposizione di serie temporali.  
**Motivo**: i sensori possono campionare a intervalli diversi; l'aggregazione riduce il rumore e rende confrontabili i dati.

---

*Documento redatto come base tecnica per tesi di laurea — IoT UNICAM Dashboard*
