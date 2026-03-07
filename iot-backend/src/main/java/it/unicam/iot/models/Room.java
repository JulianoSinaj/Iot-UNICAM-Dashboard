package it.unicam.iot.models;

import java.util.ArrayList;
import java.util.List;

public class Room {

    private String name;
    private List<Device> devices = new ArrayList<>();

    public Room() {
    }

    public Room(String name) {
        this.name = name;
    }

    public Room(String name, List<Device> devices) {
        this.name = name;
        this.devices = devices;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public List<Device> getDevices() {
        return devices;
    }

    public void setDevices(List<Device> devices) {
        this.devices = devices;
    }
}

