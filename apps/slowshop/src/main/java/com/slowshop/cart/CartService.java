package com.slowshop.cart;

import com.slowshop.product.Product;
import com.slowshop.product.ProductRepository;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/** The cart lives in Redis: one hash per user, field = product id, value = quantity. */
@Service
public class CartService {
    public record CartItem(long productId, String name, BigDecimal price, int qty, BigDecimal lineTotal) {}
    public record Cart(List<CartItem> items, BigDecimal total) {}

    private static final Duration TTL = Duration.ofHours(24);

    private final StringRedisTemplate redis;
    private final ProductRepository products;

    public CartService(StringRedisTemplate redis, ProductRepository products) {
        this.redis = redis;
        this.products = products;
    }

    private static String key(long userId) {
        return "cart:" + userId;
    }

    public void add(long userId, long productId, int qty) {
        redis.opsForHash().increment(key(userId), String.valueOf(productId), qty);
        redis.expire(key(userId), TTL);
    }

    public void remove(long userId, long productId) {
        redis.opsForHash().delete(key(userId), String.valueOf(productId));
    }

    public void clear(long userId) {
        redis.delete(key(userId));
    }

    /** productId -> qty, sorted by product id so stock rows are always locked in the same order. */
    public Map<Long, Integer> quantities(long userId) {
        Map<Long, Integer> out = new TreeMap<>();
        redis.opsForHash().entries(key(userId))
                .forEach((k, v) -> out.put(Long.parseLong((String) k), Integer.parseInt((String) v)));
        return out;
    }

    public Cart view(long userId) {
        Map<Long, Integer> qty = quantities(userId);
        Map<Long, Product> byId = products.findByIds(qty.keySet()).stream()
                .collect(Collectors.toMap(Product::id, Function.identity()));
        List<CartItem> items = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<Long, Integer> e : qty.entrySet()) {
            Product p = byId.get(e.getKey());
            if (p == null) {
                continue;
            }
            BigDecimal line = p.price().multiply(BigDecimal.valueOf(e.getValue()));
            items.add(new CartItem(p.id(), p.name(), p.price(), e.getValue(), line));
            total = total.add(line);
        }
        return new Cart(items, total);
    }
}
