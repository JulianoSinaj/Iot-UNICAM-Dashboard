package it.unicam.iot;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import io.javalin.Javalin;
import it.unicam.iot.models.University;
import it.unicam.iot.mqtt.MqttSubscriber;
import it.unicam.iot.persistence.MongoDBManager;
import it.unicam.iot.websocket.DataWebSocketServer;
import org.eclipse.paho.client.mqttv3.MqttException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

public class Main {

    public static void main(String[] args) {
        Javalin app = Javalin.create(config -> {
            config.http.defaultContentType = "application/json";
            config.bundledPlugins.enableCors(cors -> {
                cors.addRule(rule -> rule.allowHost("http://localhost:3000"));
            });
        });

        // Seed the database with the sample University hierarchy.
        MongoDBClient mongoDBClient = MongoDBClient.getInstance();
        mongoDBClient.insertSampleUniversity();

        Gson gson = new GsonBuilder()
                .setPrettyPrinting()
                .create();

        app.get("/", ctx -> ctx.result("IoT UNICAM Dashboard Backend"));

        app.get("/api/history/{deviceId}", ctx -> {
            try {
                String deviceId = ctx.pathParam("deviceId");
                if (deviceId == null || deviceId.isBlank()) {
                    ctx.status(400).result("deviceId is required");
                    return;
                }
                String range = ctx.queryParam("range");
                if (range == null || range.isBlank()) range = "30m";
                Instant startTime = calculateStartTime(range);
                var history = MongoDBManager.getInstance().getHistoryByDeviceId(deviceId, startTime);
                ctx.contentType("application/json");
                ctx.result(gson.toJson(history));
            } catch (Exception e) {
                ctx.status(500).result("{\"error\":\"" + e.getMessage().replace("\"", "\\\"") + "\"}");
            }
        });

        app.get("/api/hierarchy", ctx -> {
            University university = mongoDBClient.findUniversity();
            if (university == null) {
                ctx.status(404);
                ctx.result("No university hierarchy found in the database.");
                return;
            }

            ctx.contentType("application/json");
            ctx.result(gson.toJson(university));
        });

        app.post("/api/admin/hierarchy", ctx -> {
            try {
                String body = ctx.body();
                if (body == null || body.isBlank()) {
                    ctx.status(400).result("{\"error\":\"Request body is required\"}");
                    return;
                }
                University university = gson.fromJson(body, University.class);
                if (university == null || university.getBuildings() == null) {
                    ctx.status(400).result("{\"error\":\"Invalid hierarchy JSON\"}");
                    return;
                }
                mongoDBClient.replaceHierarchy(university);
                ctx.contentType("application/json");
                ctx.result(gson.toJson(university));
            } catch (Exception e) {
                ctx.status(400).result("{\"error\":\"" + e.getMessage().replace("\"", "\\\"") + "\"}");
            }
        });

        app.post("/api/admin/reset", ctx -> {
            try {
                mongoDBClient.resetHierarchy();
                ctx.status(200).result("{\"message\":\"Configuration reset successfully\"}");
            } catch (Exception e) {
                ctx.status(500).result("{\"error\":\"" + e.getMessage().replace("\"", "\\\"") + "\"}");
            }
        });

        app.events(listener -> listener.serverStarted(Main::onServerStarted));

        app.start(7070);
    }

    private static Instant calculateStartTime(String range) {
        if (range == null || range.isBlank()) range = "30m";
        long minutes;
        if (range.endsWith("m")) {
            minutes = Long.parseLong(range.substring(0, range.length() - 1));
        } else if (range.endsWith("h")) {
            minutes = Long.parseLong(range.substring(0, range.length() - 1)) * 60L;
        } else {
            minutes = 30;
        }
        return Instant.now().minus(minutes, ChronoUnit.MINUTES);
    }

    private static void onServerStarted() {
        System.out.println("Javalin REST API started on port 7070");

        DataWebSocketServer wsServer = new DataWebSocketServer(8080);
        wsServer.start();

        try {
            MqttSubscriber subscriber = new MqttSubscriber(wsServer);
            subscriber.connect();
            System.out.println("MQTT listener started. WebSocket at ws://localhost:8080");
        } catch (MqttException e) {
            System.err.println("Failed to start MQTT subscriber: " + e.getMessage());
        }
    }
}