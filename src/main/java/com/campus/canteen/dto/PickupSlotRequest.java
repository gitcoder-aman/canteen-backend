package com.campus.canteen.dto;

public class PickupSlotRequest {
    private String startTime; // "HH:mm" e.g. "12:00"
    private String endTime;   // "HH:mm" e.g. "12:30"
    private String slotName;  // e.g. "12:00 PM - 12:30 PM (Lunch)"
    private Integer maxCapacity;

    public PickupSlotRequest() {}

    public String getStartTime() {
        return startTime;
    }

    public void setStartTime(String startTime) {
        this.startTime = startTime;
    }

    public String getEndTime() {
        return endTime;
    }

    public void setEndTime(String endTime) {
        this.endTime = endTime;
    }

    public String getSlotName() {
        return slotName;
    }

    public void setSlotName(String slotName) {
        this.slotName = slotName;
    }

    public Integer getMaxCapacity() {
        return maxCapacity;
    }

    public void setMaxCapacity(Integer maxCapacity) {
        this.maxCapacity = maxCapacity;
    }
}
