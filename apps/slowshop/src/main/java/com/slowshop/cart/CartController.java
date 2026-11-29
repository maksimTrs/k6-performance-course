package com.slowshop.cart;

import com.slowshop.auth.AuthInterceptor;
import com.slowshop.cart.CartService.Cart;
import com.slowshop.product.ProductRepository;
import com.slowshop.web.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CartController {
    /** qty is optional and defaults to 1. */
    public record AddItemRequest(@NotNull Long productId, @Min(1) @Max(99) Integer qty) {}

    private final CartService cart;
    private final ProductRepository products;

    public CartController(CartService cart, ProductRepository products) {
        this.cart = cart;
        this.products = products;
    }

    @PostMapping("/api/cart/items")
    @ResponseStatus(HttpStatus.CREATED)
    public Cart add(@Valid @RequestBody AddItemRequest req, @RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        if (!products.exists(req.productId())) {
            throw ApiException.notFound("product");
        }
        cart.add(userId, req.productId(), req.qty() == null ? 1 : req.qty());
        return cart.view(userId);
    }

    @GetMapping("/api/cart")
    public Cart get(@RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        return cart.view(userId);
    }

    @DeleteMapping("/api/cart/items/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable long productId, @RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        cart.remove(userId, productId);
    }
}
