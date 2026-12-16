package com.campus.canteen.dto;

public class StockUpdateRequest {
    private Integer stockQuantity;
    private Boolean available;

    public StockUpdateRequest() {}

    public StockUpdateRequest(Integer stockQuantity, Boolean available) {
        this.stockQuantity = stockQuantity;
        this.available = available;
    }

    public Integer getStockQuantity() {
        return stockQuantity;
    }

    public void setStockQuantity(Integer stockQuantity) {
        this.stockQuantity = stockQuantity;
    }

    public Boolean getAvailable() {
        return available;
    }

    public void setAvailable(Boolean available) {
        this.available = available;
    }
}
