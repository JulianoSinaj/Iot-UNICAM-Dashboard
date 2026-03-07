package it.unicam.iot.mqtt;

import com.fasterxml.jackson.databind.ObjectMapper;
import it.unicam.iot.models.SensorData;
import it.unicam.iot.persistence.MongoDBManager;
import it.unicam.iot.websocket.DataWebSocketServer;
import org.eclipse.paho.client.mqttv3.*;

import java.util.concurrent.atomic.AtomicBoolean;

public class MqttSubscriber implements MqttCallback {

    private static final String BROKER_URL = "wss://93-38-124-77.ip70.fastwebnet.it:443/mqtt";
    private static final String USERNAME = "bigdata";
    private static final String PASSWORD = "Un0$retr!val££43";
    private static final String TOPIC = "/sensors/#";
    private static final String CLIENT_ID = "iot-unicam-dashboard-" + System.currentTimeMillis();

    private static final int RECONNECT_DELAY_MS = 1500;
    private static final int MAX_RECONNECT_DELAY_MS = 10_000;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final DataWebSocketServer webSocketServer;
    private MqttClient client;
    private final AtomicBoolean reconnecting = new AtomicBoolean(false);

    public MqttSubscriber(DataWebSocketServer webSocketServer) {
        this.webSocketServer = webSocketServer;
    }

    public void connect() throws MqttException {
        client = new MqttClient(BROKER_URL, CLIENT_ID);

        MqttConnectOptions options = new MqttConnectOptions();
        options.setUserName(USERNAME);
        options.setPassword(PASSWORD.toCharArray());
        options.setCleanSession(true);
        options.setAutomaticReconnect(true);
        options.setMaxReconnectDelay(MAX_RECONNECT_DELAY_MS);

        client.setCallback(this);
        client.connect(options);

        client.subscribe(TOPIC);
        System.out.println("MQTT Subscriber connected. Subscribed to: " + TOPIC);
    }

    public void disconnect() throws MqttException {
        if (client != null && client.isConnected()) {
            client.disconnect();
            client.close();
            System.out.println("MQTT Subscriber disconnected.");
        }
    }

    @Override
    public void messageArrived(String topic, MqttMessage message) throws Exception {
        if (!topic.endsWith("/data") && !topic.endsWith("/buffered")) {
            return;
        }
        String payload = new String(message.getPayload());
        try {
            SensorData sensorData = objectMapper.readValue(payload, SensorData.class);
            boolean isBuffered = topic.endsWith("/buffered");

            MongoDBManager.getInstance().saveSensorData(sensorData, isBuffered);

            System.out.println("New data received: [" + sensorData.getDeviceId() + "]");
            if (webSocketServer != null) {
                webSocketServer.broadcast(payload);
            }
        } catch (Exception e) {
            System.err.println("Failed to parse MQTT message: " + e.getMessage());
        }
    }

    @Override
    public void connectionLost(Throwable cause) {
        System.err.println("MQTT connection lost: " + (cause != null ? cause.getMessage() : "unknown"));
        scheduleReconnect();
    }

    private void scheduleReconnect() {
        if (!reconnecting.compareAndSet(false, true)) {
            return;
        }
        Thread reconnectThread = new Thread(() -> {
            try {
                int delay = RECONNECT_DELAY_MS;
                while (client != null && !client.isConnected()) {
                    Thread.sleep(delay);
                    try {
                        client.reconnect();
                        client.subscribe(TOPIC);
                        System.out.println("MQTT Subscriber reconnected. Subscribed to: " + TOPIC);
                        break;
                    } catch (MqttException e) {
                        System.err.println("MQTT reconnect attempt failed: " + e.getMessage() + " — retrying in " + (delay / 1000) + "s");
                        delay = Math.min(delay * 2, MAX_RECONNECT_DELAY_MS);
                    }
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                System.err.println("MQTT reconnect thread interrupted");
            } finally {
                reconnecting.set(false);
            }
        }, "mqtt-reconnect");
        reconnectThread.setDaemon(true);
        reconnectThread.start();
    }

    @Override
    public void deliveryComplete(IMqttDeliveryToken token) {
        // Not used for subscriber
    }
}
