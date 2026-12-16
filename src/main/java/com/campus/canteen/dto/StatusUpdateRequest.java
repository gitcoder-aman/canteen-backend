package com.campus.canteen.dto;

import com.campus.canteen.entity.OrderStatus;

public class StatusUpdateRequest {
    private OrderStatus status;
    private String cancelReason;

    public StatusUpdateRequest() {}

    public StatusUpdateRequest(OrderStatus status, String cancelReason) {
        this.status = status;
        this.cancelReason = cancelReason;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public String getCancelReason() {
        return cancelReason;
    }

    public void setCancelReason(String cancelReason) {
        this.cancelReason = cancelReason;
    }
}
