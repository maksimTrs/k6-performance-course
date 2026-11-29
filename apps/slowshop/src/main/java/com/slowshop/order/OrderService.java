package com.slowshop.order;

import com.slowshop.cart.CartService;
import com.slowshop.product.Product;
import com.slowshop.product.ProductRepository;
import com.slowshop.web.ApiException;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class OrderService {
    public record OrderItem(long productId, String name, int qty, BigDecimal price) {}
    public record Order(long id, String status, BigDecimal total, OffsetDateTime createdAt, List<OrderItem> items) {}
    public record OrderPage(List<Order> items, int page, int size, long total) {}

    private static final int PAGE_SIZE = 20;

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final CartService cart;
    private final ProductRepository products;
    private final StockService stock;

    public OrderService(JdbcTemplate jdbc, TransactionTemplate tx, CartService cart, ProductRepository products, StockService stock) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.cart = cart;
        this.products = products;
        this.stock = stock;
    }

    /** Checkout: turn the user's cart into an order, in one database transaction. */
    public Order checkout(long userId) {
        Map<Long, Integer> quantities = cart.quantities(userId);
        if (quantities.isEmpty()) {
            throw ApiException.badRequest("cart is empty");
        }
        Order order = tx.execute(status -> {
            Map<Long, Product> byId = products.findByIds(quantities.keySet()).stream()
                    .collect(Collectors.toMap(Product::id, Function.identity()));
            stock.reserve(quantities);
            BigDecimal total = BigDecimal.ZERO;
            for (Map.Entry<Long, Integer> e : quantities.entrySet()) {
                total = total.add(byId.get(e.getKey()).price().multiply(BigDecimal.valueOf(e.getValue())));
            }
            Long orderId = jdbc.queryForObject(
                    "INSERT INTO orders(user_id, status, total) VALUES (?, 'PAID', ?) RETURNING id", Long.class, userId, total);
            for (Map.Entry<Long, Integer> e : quantities.entrySet()) {
                jdbc.update("INSERT INTO order_items(order_id, product_id, qty, price) VALUES (?,?,?,?)",
                        orderId, e.getKey(), e.getValue(), byId.get(e.getKey()).price());
            }
            return new Order(orderId, "PAID", total, null, null);
        });
        cart.clear(userId);
        return order;
    }

    public Order get(long userId, long orderId) {
        List<Order> rows = jdbc.query("SELECT id, status, total, created_at FROM orders WHERE id = ? AND user_id = ?",
                (rs, i) -> new Order(rs.getLong("id"), rs.getString("status"), rs.getBigDecimal("total"),
                        rs.getObject("created_at", OffsetDateTime.class), null), orderId, userId);
        if (rows.isEmpty()) {
            throw ApiException.notFound("order");
        }
        List<OrderItem> items = jdbc.query("SELECT oi.product_id, p.name, oi.qty, oi.price FROM order_items oi "
                        + "JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ? ORDER BY oi.id",
                (rs, i) -> new OrderItem(rs.getLong("product_id"), rs.getString("name"), rs.getInt("qty"), rs.getBigDecimal("price")), orderId);
        Order o = rows.get(0);
        return new Order(o.id(), o.status(), o.total(), o.createdAt(), items);
    }

    /**
     * A user's orders, newest first. Both queries filter on orders.user_id.
     * With idx_orders_user_id this is an index lookup; the missing_index fault makes it a full table scan.
     */
    public OrderPage list(long userId, int page) {
        int p = Math.max(page, 1);
        Long total = jdbc.queryForObject("SELECT count(*) FROM orders WHERE user_id = ?", Long.class, userId);
        List<Order> items = jdbc.query("SELECT id, status, total, created_at FROM orders WHERE user_id = ? "
                        + "ORDER BY id DESC LIMIT ? OFFSET ?",
                (rs, i) -> new Order(rs.getLong("id"), rs.getString("status"), rs.getBigDecimal("total"),
                        rs.getObject("created_at", OffsetDateTime.class), null), userId, PAGE_SIZE, (p - 1) * PAGE_SIZE);
        return new OrderPage(items, p, PAGE_SIZE, total == null ? 0 : total);
    }
}
