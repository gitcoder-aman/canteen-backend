package com.campus.canteen.dto;

public class CounterRequest {
    private String name;
    private String description;

    public CounterRequest() {}

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
