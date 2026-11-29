package com.slowshop.order;

import com.slowshop.auth.AuthInterceptor;
import com.slowshop.order.OrderService.Order;
import com.slowshop.order.OrderService.OrderPage;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class OrderController {
    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    /** Checkout the cart. The body is ignored; send {}. */
    @PostMapping("/api/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public Order checkout(@RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        return orders.checkout(userId);
    }

    @GetMapping("/api/orders/{id}")
    public Order get(@PathVariable long id, @RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        return orders.get(userId, id);
    }

    @GetMapping("/api/orders")
    public OrderPage list(@RequestParam(defaultValue = "1") int page, @RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        return orders.list(userId, page);
    }
}
