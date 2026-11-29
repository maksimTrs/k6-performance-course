package com.slowshop.fault;

import com.slowshop.config.SlowShopProperties;
import com.slowshop.supplier.SupplierClient;
import com.slowshop.web.LeakFilter;
import com.zaxxer.hikari.HikariDataSource;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** The faults that have to DO something at the moment they are switched, not on each request. */
@Component
public class FaultEffects {
    private static final Logger log = LoggerFactory.getLogger(FaultEffects.class);

    public FaultEffects(FaultRegistry faults, DataSource dataSource, JdbcTemplate jdbc, SupplierClient supplier,
                        SlowShopProperties props, org.springframework.data.redis.core.StringRedisTemplate redis) {
        HikariDataSource pool = (HikariDataSource) dataSource;
        int normalPoolSize = pool.getMaximumPoolSize();

        faults.onChange((fault, enabled) -> {
            switch (fault) {
                case MISSING_INDEX -> {
                    // FAULT missing_index: a real DROP INDEX. Check it with \d orders or EXPLAIN in psql.
                    jdbc.execute(enabled ? "DROP INDEX IF EXISTS idx_orders_user_id"
                            : "CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id)");
                }
                case SMALL_POOL -> {
                    // FAULT small_pool: HikariCP lets us resize a live pool through its MXBean.
                    int size = enabled ? props.fault().smallPoolSize() : normalPoolSize;
                    if (enabled) {
                        pool.getHikariConfigMXBean().setMinimumIdle(size);
                        pool.getHikariConfigMXBean().setMaximumPoolSize(size);
                    } else {
                        pool.getHikariConfigMXBean().setMaximumPoolSize(size);
                        pool.getHikariConfigMXBean().setMinimumIdle(size);
                    }
                    // Retire the connections that exist now, so the new size applies at once.
                    if (pool.getHikariPoolMXBean() != null) {
                        pool.getHikariPoolMXBean().softEvictConnections();
                    }
                    log.warn("Connection pool size is now {}", size);
                }
                case SLOW_SUPPLIER -> supplier.setSlow(enabled);
                case CACHE_STAMPEDE -> {
                    // Throw the cached reports away, so the new expiry time counts from this moment
                    // and not from whenever the old 60-second entries happen to run out.
                    try {
                        java.util.Set<String> keys = redis.keys("report:top:*");
                        if (keys != null && !keys.isEmpty()) {
                            redis.delete(keys);
                        }
                    } catch (RuntimeException e) {
                        log.warn("Could not clear the report cache: {}", e.getMessage());
                    }
                }
                case MEMORY_LEAK -> {
                    if (!enabled) {
                        LeakFilter.clear(); // switching the fault off lets the garbage collector take it all back
                    }
                }
                default -> { }
            }
        });
        // After a restart every fault is off, so make the outside world agree with that.
        supplier.setSlow(false);
    }
}
