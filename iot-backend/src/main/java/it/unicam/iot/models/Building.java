package it.unicam.iot.models;

import java.util.ArrayList;
import java.util.List;

public class Building {

    private String name;
    private List<Floor> floors = new ArrayList<>();

    public Building() {
    }

    public Building(String name) {
        this.name = name;
    }

    public Building(String name, List<Floor> floors) {
        this.name = name;
        this.floors = floors;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public List<Floor> getFloors() {
        return floors;
    }

    public void setFloors(List<Floor> floors) {
        this.floors = floors;
    }
}

