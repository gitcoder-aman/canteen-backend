package com.campus.canteen.entity;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(name = "pickup_slots")
public class PickupSlot {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalTime startTime;

    @Column(nullable = false)
    private LocalTime endTime;

    @Column(nullable = false)
    private String slotName;

    @Column(nullable = false)
    private int maxCapacity = 20;

    @Column(nullable = false)
    private boolean active = true;

    public PickupSlot() {}

    public PickupSlot(LocalTime startTime, LocalTime endTime, String slotName, int maxCapacity) {
        this.startTime = startTime;
        this.endTime = endTime;
        this.slotName = slotName;
        this.maxCapacity = maxCapacity;
        this.active = true;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public String getSlotName() {
        return slotName;
    }

    public void setSlotName(String slotName) {
        this.slotName = slotName;
    }

    public int getMaxCapacity() {
        return maxCapacity;
    }

    public void setMaxCapacity(int maxCapacity) {
        this.maxCapacity = maxCapacity;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
