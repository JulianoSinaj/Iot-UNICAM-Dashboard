package it.unicam.iot.models;

import java.util.ArrayList;
import java.util.List;

public class Floor {

    private int floorNumber;
    private String mapUrl;
    private List<Room> rooms = new ArrayList<>();

    public Floor() {
    }

    public Floor(int floorNumber, String mapUrl) {
        this.floorNumber = floorNumber;
        this.mapUrl = mapUrl;
    }

    public Floor(int floorNumber, String mapUrl, List<Room> rooms) {
        this.floorNumber = floorNumber;
        this.mapUrl = mapUrl;
        this.rooms = rooms;
    }

    public int getFloorNumber() {
        return floorNumber;
    }

    public void setFloorNumber(int floorNumber) {
        this.floorNumber = floorNumber;
    }

    public String getMapUrl() {
        return mapUrl;
    }

    public void setMapUrl(String mapUrl) {
        this.mapUrl = mapUrl;
    }

    public List<Room> getRooms() {
        return rooms;
    }

    public void setRooms(List<Room> rooms) {
        this.rooms = rooms;
    }
}

