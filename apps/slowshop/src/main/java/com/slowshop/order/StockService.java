package com.slowshop.order;

import com.slowshop.config.SlowShopProperties;
import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import com.slowshop.web.ApiException;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** Takes stock for an order. Runs inside the checkout transaction. */
@Service
public class StockService {
    /** One lock for the whole shop. Only the lock_contention fault uses it. */
    private static final Object GLOBAL_STOCK_LOCK = new Object();

    private final JdbcTemplate jdbc;
    private final FaultRegistry faults;
    private final int lockHoldMs;

    public StockService(JdbcTemplate jdbc, FaultRegistry faults, SlowShopProperties props) {
        this.jdbc = jdbc;
        this.faults = faults;
        this.lockHoldMs = props.fault().lockHoldMs();
    }

    public void reserve(Map<Long, Integer> quantities) {
        if (faults.on(Fault.LOCK_CONTENTION)) {
            // FAULT lock_contention: every checkout in the JVM takes the same monitor and holds it
            // while it talks to the database and "syncs the warehouse". Checkouts run one at a time.
            synchronized (GLOBAL_STOCK_LOCK) {
                reserveRows(quantities);
                syncWarehouse();
            }
        } else {
            // Healthy: the database row lock from UPDATE is enough, and only for the rows we touch.
            reserveRows(quantities);
        }
    }

    private void reserveRows(Map<Long, Integer> quantities) {
        for (Map.Entry<Long, Integer> e : quantities.entrySet()) {
            int updated = jdbc.update("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
                    e.getValue(), e.getKey(), e.getValue());
            if (updated == 0) {
                throw new ApiException(HttpStatus.CONFLICT, "not enough stock for product " + e.getKey());
            }
        }
    }

    private void syncWarehouse() {
        try {
            Thread.sleep(lockHoldMs);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }
}
