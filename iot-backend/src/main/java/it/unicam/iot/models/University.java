package it.unicam.iot.models;

import java.util.ArrayList;
import java.util.List;

public class University {

    private String name;
    private List<Building> buildings = new ArrayList<>();

    public University() {
    }

    public University(String name) {
        this.name = name;
    }

    public University(String name, List<Building> buildings) {
        this.name = name;
        this.buildings = buildings;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public List<Building> getBuildings() {
        return buildings;
    }

    public void setBuildings(List<Building> buildings) {
        this.buildings = buildings;
    }
}
