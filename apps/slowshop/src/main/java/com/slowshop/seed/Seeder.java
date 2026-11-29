package com.slowshop.seed;

import com.slowshop.config.SlowShopProperties;
import com.slowshop.user.UserController;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Creates the schema and fills it with the same data every time:
 * users user1..userN@example.test (password Passw0rd!), products, reviews, orders and order items.
 * The rows are generated inside Postgres with generate_series, which is far faster than inserting from Java.
 */
@Component
public class Seeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(Seeder.class);
    public static final String SEED_PASSWORD = "Passw0rd!";

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final StringRedisTemplate redis;
    private final SlowShopProperties.Seed sizes;

    public Seeder(JdbcTemplate jdbc, TransactionTemplate tx, StringRedisTemplate redis, SlowShopProperties props) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.redis = redis;
        this.sizes = props.seed();
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        String schema = new ClassPathResource("schema.sql").getContentAsString(StandardCharsets.UTF_8);
        for (String statement : schema.replaceAll("(?m)^--.*$", "").split(";")) {
            if (!statement.isBlank()) {
                jdbc.execute(statement);
            }
        }
        Long products = jdbc.queryForObject("SELECT count(*) FROM products", Long.class);
        if (products == null || products == 0) {
            reseed();
        } else {
            log.info("Database already has {} products, not seeding", products);
        }
    }

    /** Wipes every table and the Redis database, then loads the seed data again. */
    public synchronized Map<String, Object> reseed() {
        long start = System.currentTimeMillis();
        String hash = UserController.HASHER.encode(SEED_PASSWORD);
        tx.executeWithoutResult(status -> {
            jdbc.execute("TRUNCATE users, products, reviews, orders, order_items RESTART IDENTITY");
            jdbc.execute("SELECT setseed(0.42)"); // same random numbers on every reseed
            jdbc.update("INSERT INTO users(email, password_hash, name) "
                    + "SELECT 'user' || n || '@example.test', ?, 'User ' || n FROM generate_series(1, ?) n", hash, sizes.users());
            jdbc.update("INSERT INTO products(name, price, category, stock, description) "
                    + "SELECT (ARRAY['Rustic','Sleek','Compact','Classic','Smart','Eco','Bold','Cosy','Urban','Nordic'])[1 + n % 10] || ' ' || "
                    + "(ARRAY['Lamp','Chair','Backpack','Kettle','Headphones','Notebook','Mug','Desk','Jacket','Speaker','Bottle','Watch'])[1 + (n / 10) % 12] || ' ' || n, "
                    + "round((5 + random() * 495)::numeric, 2), "
                    + "(ARRAY['home','office','outdoor','kitchen','audio','fashion','travel','gadgets'])[1 + n % 8], "
                    + "100000 + (random() * 900)::int, "
                    + "'Product number ' || n || '. Made for the SlowShop demo catalogue. ' || repeat('Solid, simple and fairly priced. ', 3) "
                    + "FROM generate_series(1, ?) n", sizes.products());
            jdbc.update("INSERT INTO reviews(product_id, user_id, rating, text, created_at) "
                    + "SELECT 1 + floor(random() * ?)::int, 1 + floor(random() * ?)::int, 1 + floor(random() * 5)::int, "
                    + "(ARRAY['Great value.','Does the job.','Not what I expected.','Would buy again.','Arrived late but works well.'])[1 + n % 5], "
                    + "now() - (random() * 365) * interval '1 day' FROM generate_series(1, ?) n",
                    sizes.products(), sizes.users(), sizes.reviews());
            jdbc.update("INSERT INTO orders(user_id, status, note, created_at) "
                    + "SELECT 1 + floor(random() * ?)::int, (ARRAY['PAID','PAID','PAID','SHIPPED','DELIVERED'])[1 + n % 5], "
                    + "repeat('seeded order ', 12), now() - (random() * 365) * interval '1 day' FROM generate_series(1, ?) n",
                    sizes.users(), sizes.orders());
            jdbc.update("INSERT INTO order_items(order_id, product_id, qty, price) "
                    + "SELECT x.oid, p.id, x.qty, p.price FROM ("
                    + "  SELECT o.id AS oid, 1 + floor(random() * ?)::int AS pid, 1 + floor(random() * 3)::int AS qty "
                    + "  FROM orders o CROSS JOIN generate_series(1, 2)) x JOIN products p ON p.id = x.pid", sizes.products());
            jdbc.update("UPDATE orders o SET total = s.t FROM ("
                    + "SELECT order_id, sum(qty * price) AS t FROM order_items GROUP BY order_id) s WHERE s.order_id = o.id");
        });
        jdbc.execute("CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id)");
        jdbc.execute("ANALYZE");
        try {
            redis.execute((org.springframework.data.redis.core.RedisCallback<Object>) c -> {
                c.serverCommands().flushDb();
                return null;
            });
        } catch (RuntimeException e) {
            log.warn("Could not flush Redis: {}", e.getMessage());
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("users", sizes.users());
        out.put("products", sizes.products());
        out.put("reviews", sizes.reviews());
        out.put("orders", sizes.orders());
        out.put("orderItems", sizes.orders() * 2);
        out.put("tookMs", System.currentTimeMillis() - start);
        log.info("Seeded {}", out);
        return out;
    }
}
