package it.unicam.iot.models;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public class SensorData {

    @JsonProperty("device_id")
    private String deviceId;

    @JsonProperty("collected_at")
    private long collectedAt;

    private Double temperature;
    private Double humidity;
    private Double light;
    private Double co2;
    private Double tvoc;
    private Double eco2;

    public String getDeviceId() {
        return deviceId;
    }

    public void setDeviceId(String deviceId) {
        this.deviceId = deviceId;
    }

    public long getCollectedAt() {
        return collectedAt;
    }

    public void setCollectedAt(long collectedAt) {
        this.collectedAt = collectedAt;
    }

    public Double getTemperature() {
        return temperature;
    }

    public void setTemperature(Double temperature) {
        this.temperature = temperature;
    }

    public Double getHumidity() {
        return humidity;
    }

    public void setHumidity(Double humidity) {
        this.humidity = humidity;
    }

    public Double getLight() {
        return light;
    }

    public void setLight(Double light) {
        this.light = light;
    }

    public Double getCo2() {
        return co2;
    }

    public void setCo2(Double co2) {
        this.co2 = co2;
    }

    public Double getTvoc() {
        return tvoc;
    }

    public void setTvoc(Double tvoc) {
        this.tvoc = tvoc;
    }

    public Double getEco2() {
        return eco2;
    }

    public void setEco2(Double eco2) {
        this.eco2 = eco2;
    }
}
