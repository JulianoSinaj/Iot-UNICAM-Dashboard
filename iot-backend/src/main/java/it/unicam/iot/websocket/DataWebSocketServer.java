package it.unicam.iot.websocket;

import org.java_websocket.WebSocket;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.server.WebSocketServer;

import java.net.InetSocketAddress;

/**
 * WebSocket server that broadcasts MQTT sensor data to connected React clients.
 * Runs on port 8080 and handles connections/disconnections gracefully.
 */
public class DataWebSocketServer extends WebSocketServer {

    public DataWebSocketServer(int port) {
        super(new InetSocketAddress(port));
    }

    @Override
    public void onOpen(WebSocket conn, ClientHandshake handshake) {
        System.out.println("WebSocket client connected: " + conn.getRemoteSocketAddress());
    }

    @Override
    public void onClose(WebSocket conn, int code, String reason, boolean remote) {
        System.out.println("WebSocket client disconnected: " + conn.getRemoteSocketAddress() + " (" + reason + ")");
    }

    @Override
    public void onMessage(WebSocket conn, String message) {
        // Server does not process incoming messages; it only broadcasts MQTT data.
    }

    @Override
    public void onError(WebSocket conn, Exception ex) {
        if (conn != null) {
            System.err.println("WebSocket error for " + conn.getRemoteSocketAddress() + ": " + ex.getMessage());
        } else {
            System.err.println("WebSocket server error: " + ex.getMessage());
        }
    }

    @Override
    public void onStart() {
        System.out.println("DataWebSocketServer started on port " + getPort());
    }

    // Inherits broadcast(String) from WebSocketServer for sending JSON to all connected clients
}
