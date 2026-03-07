package it.unicam.iot.models;

public class Device {

    private String id;
    private String type;
    private String mqttTopic;

    public Device() {
    }

    public Device(String id, String type, String mqttTopic) {
        this.id = id;
        this.type = type;
        this.mqttTopic = mqttTopic;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getMqttTopic() {
        return mqttTopic;
    }

    public void setMqttTopic(String mqttTopic) {
        this.mqttTopic = mqttTopic;
    }
}

