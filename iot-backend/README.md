# IoT UNICAM Dashboard - Backend

Pure Java backend (no Spring Boot) for the IoT UNICAM Dashboard diploma thesis.

## Tech stack

- Java 17
- Maven
- Javalin (lightweight HTTP server / web framework)
- MongoDB Java Driver (sync)
- Eclipse Paho MQTT client
- Gson (JSON)

## Project structure

- `src/main/java/it/unicam/iot/Main.java` - entry point; Javalin REST API on port 7070, DataWebSocketServer on port 8080.
- `src/main/java/it/unicam/iot/MongoDBClient.java` - singleton wrapper for the MongoDB client.

## Run the server

From the `iot-backend` directory:

```bash
mvn clean compile
mvn -q exec:java -Dexec.mainClass="it.unicam.iot.Main"
```

Or run the `Main` class directly from your IDE.

When it works, you should see `Javalin REST API started on port 7070`, `DataWebSocketServer started on port 8080`, and `MQTT listener started`.

