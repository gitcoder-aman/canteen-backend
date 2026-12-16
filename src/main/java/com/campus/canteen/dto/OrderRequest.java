package com.campus.canteen.dto;

import java.util.List;

public class OrderRequest {
    private Long pickupSlotId;
    private List<OrderItemRequest> items;
    private String paymentMethod; // e.g. "STRIPE_TEST"

    public OrderRequest() {}

    public Long getPickupSlotId() {
        return pickupSlotId;
    }

    public void setPickupSlotId(Long pickupSlotId) {
        this.pickupSlotId = pickupSlotId;
    }

    public List<OrderItemRequest> getItems() {
        return items;
    }

    public void setItems(List<OrderItemRequest> items) {
        this.items = items;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }
}
