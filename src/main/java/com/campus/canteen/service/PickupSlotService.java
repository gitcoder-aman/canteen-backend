package com.campus.canteen.service;

import com.campus.canteen.dto.PickupSlotRequest;
import com.campus.canteen.entity.PickupSlot;
import com.campus.canteen.repository.OrderRepository;
import com.campus.canteen.repository.PickupSlotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.util.*;

@Service
public class PickupSlotService {

    private final PickupSlotRepository pickupSlotRepository;
    private final OrderRepository orderRepository;

    public PickupSlotService(PickupSlotRepository pickupSlotRepository, OrderRepository orderRepository) {
        this.pickupSlotRepository = pickupSlotRepository;
        this.orderRepository = orderRepository;
    }

    public List<Map<String, Object>> getAvailableSlots() {
        List<PickupSlot> slots = pickupSlotRepository.findByActiveTrueOrderByStartTimeAsc();
        List<Map<String, Object>> result = new ArrayList<>();

        for (PickupSlot slot : slots) {
            int bookedOrders = orderRepository.countActiveOrdersForSlot(slot.getId());
            int remainingCapacity = Math.max(0, slot.getMaxCapacity() - bookedOrders);

            Map<String, Object> map = new HashMap<>();
            map.put("id", slot.getId());
            map.put("startTime", slot.getStartTime().toString());
            map.put("endTime", slot.getEndTime().toString());
            map.put("slotName", slot.getSlotName());
            map.put("maxCapacity", slot.getMaxCapacity());
            map.put("bookedOrders", bookedOrders);
            map.put("remainingCapacity", remainingCapacity);
            map.put("isFull", remainingCapacity <= 0);

            result.add(map);
        }
        return result;
    }

    public List<Map<String, Object>> getAllSlots() {
        List<PickupSlot> slots = pickupSlotRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();

        for (PickupSlot slot : slots) {
            int bookedOrders = orderRepository.countActiveOrdersForSlot(slot.getId());
            int remainingCapacity = Math.max(0, slot.getMaxCapacity() - bookedOrders);

            Map<String, Object> map = new HashMap<>();
            map.put("id", slot.getId());
            map.put("startTime", slot.getStartTime().toString());
            map.put("endTime", slot.getEndTime().toString());
            map.put("slotName", slot.getSlotName());
            map.put("maxCapacity", slot.getMaxCapacity());
            map.put("bookedOrders", bookedOrders);
            map.put("remainingCapacity", remainingCapacity);
            map.put("active", slot.isActive());
            map.put("isFull", remainingCapacity <= 0);

            result.add(map);
        }
        return result;
    }

    public PickupSlot getSlotById(Long id) {
        return pickupSlotRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Pickup slot not found with ID: " + id));
    }

    @Transactional
    public PickupSlot createSlot(PickupSlotRequest request) {
        if (request.getStartTime() == null || request.getEndTime() == null) {
            throw new IllegalArgumentException("Start time and end time are required (HH:mm format)");
        }
        if (request.getMaxCapacity() == null || request.getMaxCapacity() <= 0) {
            throw new IllegalArgumentException("Maximum capacity must be greater than zero");
        }

        LocalTime start = LocalTime.parse(request.getStartTime());
        LocalTime end = LocalTime.parse(request.getEndTime());

        String name = request.getSlotName();
        if (name == null || name.trim().isEmpty()) {
            name = start + " - " + end;
        }

        PickupSlot slot = new PickupSlot(start, end, name.trim(), request.getMaxCapacity());
        return pickupSlotRepository.save(slot);
    }

    @Transactional
    public PickupSlot updateSlot(Long slotId, PickupSlotRequest request) {
        PickupSlot slot = getSlotById(slotId);

        if (request.getMaxCapacity() != null) {
            int currentBooked = orderRepository.countActiveOrdersForSlot(slotId);
            // SRS 3.4.9: The system should not allow the admin to reduce the slot capacity
            // below the number of orders already booked.
            if (request.getMaxCapacity() < currentBooked) {
                throw new IllegalArgumentException("Cannot reduce slot capacity to " + request.getMaxCapacity() +
                        ". There are already " + currentBooked + " orders booked for this slot.");
            }
            slot.setMaxCapacity(request.getMaxCapacity());
        }

        if (request.getStartTime() != null) {
            slot.setStartTime(LocalTime.parse(request.getStartTime()));
        }
        if (request.getEndTime() != null) {
            slot.setEndTime(LocalTime.parse(request.getEndTime()));
        }
        if (request.getSlotName() != null && !request.getSlotName().trim().isEmpty()) {
            slot.setSlotName(request.getSlotName().trim());
        }

        return pickupSlotRepository.save(slot);
    }

    @Transactional
    public void toggleSlotActive(Long slotId) {
        PickupSlot slot = getSlotById(slotId);
        slot.setActive(!slot.isActive());
        pickupSlotRepository.save(slot);
    }
}
