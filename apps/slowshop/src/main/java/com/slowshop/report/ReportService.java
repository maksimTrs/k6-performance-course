package com.slowshop.report;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.slowshop.config.SlowShopProperties;
import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Top products by revenue over the last N days: a join over orders (200k) and order_items (400k).
 * It is slow on purpose, so the result is cached in Redis.
 *
 * Healthy: 60 s TTL and a per-key lock, so on expiry ONE request recomputes and the rest wait for it.
 * FAULT cache_stampede: 1 s TTL and no lock, so on every expiry ALL waiting requests run the heavy query at once.
 */
@Service
public class ReportService {
    public record TopProduct(long id, String name, String category, long units, BigDecimal revenue) {}
    public record Report(int days, Instant generatedAt, List<TopProduct> items) {}
    public record Result(Report report, boolean cacheHit) {}

    private final JdbcTemplate jdbc;
    private final StringRedisTemplate redis;
    private final ObjectMapper json;
    private final FaultRegistry faults;
    private final Duration ttl;
    private final Duration stampedeTtl;
    private final ConcurrentHashMap<Integer, Object> locks = new ConcurrentHashMap<>();
    private final Counter hits;
    private final Counter misses;

    public ReportService(JdbcTemplate jdbc, StringRedisTemplate redis, ObjectMapper json, FaultRegistry faults,
                         SlowShopProperties props, MeterRegistry meters) {
        this.jdbc = jdbc;
        this.redis = redis;
        this.json = json;
        this.faults = faults;
        this.ttl = Duration.ofSeconds(props.fault().reportCacheTtlSeconds());
        this.stampedeTtl = Duration.ofSeconds(props.fault().stampedeTtlSeconds());
        this.hits = Counter.builder("slowshop.report.cache").tag("result", "hit").register(meters);
        this.misses = Counter.builder("slowshop.report.cache").tag("result", "miss").register(meters);
    }

    public Result topProducts(int days, boolean skipCache) {
        String key = "report:top:" + days;
        if (skipCache) {
            misses.increment();
            Report report = compute(days);
            write(key, report, faults.on(Fault.CACHE_STAMPEDE) ? stampedeTtl : ttl);
            return new Result(report, false);
        }
        Report cached = read(key);
        if (cached != null) {
            hits.increment();
            return new Result(cached, true);
        }
        if (faults.on(Fault.CACHE_STAMPEDE)) {
            // FAULT cache_stampede: no lock. Every request that saw the miss computes the report itself.
            misses.increment();
            Report fresh = compute(days);
            write(key, fresh, stampedeTtl);
            return new Result(fresh, false);
        }
        synchronized (locks.computeIfAbsent(days, d -> new Object())) {
            cached = read(key); // someone else may have filled it while we waited for the lock
            if (cached != null) {
                hits.increment();
                return new Result(cached, true);
            }
            misses.increment();
            Report fresh = compute(days);
            write(key, fresh, ttl);
            return new Result(fresh, false);
        }
    }

    private Report compute(int days) {
        List<TopProduct> items = jdbc.query(
                "SELECT p.id, p.name, p.category, sum(oi.qty) AS units, sum(oi.qty * oi.price) AS revenue "
                        + "FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id "
                        + "WHERE o.created_at >= now() - make_interval(days => ?) "
                        + "GROUP BY p.id, p.name, p.category ORDER BY revenue DESC LIMIT 10",
                (rs, i) -> new TopProduct(rs.getLong("id"), rs.getString("name"), rs.getString("category"),
                        rs.getLong("units"), rs.getBigDecimal("revenue")), days);
        return new Report(days, Instant.now(), items);
    }

    private Report read(String key) {
        try {
            String s = redis.opsForValue().get(key);
            return s == null ? null : json.readValue(s, Report.class);
        } catch (Exception e) {
            return null; // a broken cache must never break the page
        }
    }

    private void write(String key, Report report, Duration ttl) {
        try {
            redis.opsForValue().set(key, json.writeValueAsString(report), ttl);
        } catch (Exception e) {
            // ignore: the next request recomputes
        }
    }
}
