package com.campus.canteen.controller;

import com.campus.canteen.dto.ApiResponse;
import com.campus.canteen.dto.PickupSlotRequest;
import com.campus.canteen.entity.PickupSlot;
import com.campus.canteen.service.PickupSlotService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/slots")
public class PickupSlotController {

    private final PickupSlotService pickupSlotService;

    public PickupSlotController(PickupSlotService pickupSlotService) {
        this.pickupSlotService = pickupSlotService;
    }

    // Public for students during order placement
    @GetMapping("/available")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAvailableSlots() {
        return ResponseEntity.ok(ApiResponse.ok(pickupSlotService.getAvailableSlots()));
    }

    // Admin endpoints
    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAllSlotsAdmin() {
        return ResponseEntity.ok(ApiResponse.ok(pickupSlotService.getAllSlots()));
    }

    @PostMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PickupSlot>> createSlot(@RequestBody PickupSlotRequest request) {
        try {
            PickupSlot slot = pickupSlotService.createSlot(request);
            return ResponseEntity.ok(ApiResponse.ok("Pickup slot created successfully", slot));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/admin/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PickupSlot>> updateSlot(
            @PathVariable Long id,
            @RequestBody PickupSlotRequest request) {
        try {
            PickupSlot slot = pickupSlotService.updateSlot(id, request);
            return ResponseEntity.ok(ApiResponse.ok("Pickup slot updated successfully", slot));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PatchMapping("/admin/{id}/toggle")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> toggleSlot(@PathVariable Long id) {
        try {
            pickupSlotService.toggleSlotActive(id);
            return ResponseEntity.ok(ApiResponse.ok("Pickup slot status updated successfully", null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
