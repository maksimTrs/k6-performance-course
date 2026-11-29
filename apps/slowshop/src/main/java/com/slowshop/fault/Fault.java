package com.slowshop.fault;

import java.util.Arrays;
import java.util.Optional;

/**
 * The nine planted faults. The lower-case names are a public contract:
 * k6 scripts, dashboards and lessons switch them by name with PUT /admin/faults/{name}.
 */
public enum Fault {
    N_PLUS_ONE("Product list runs one extra reviews query per row"),
    MISSING_INDEX("Index on orders(user_id) is dropped, so order lookups scan the table"),
    SMALL_POOL("Database connection pool shrinks to 3 connections"),
    THREAD_STARVE("Product page waits for a 2-thread executor that sleeps"),
    MEMORY_LEAK("Every API request adds bytes to a static list that is never cleared"),
    SLOW_SUPPLIER("Supplier answers in 2-3 s and the client has no timeout"),
    CACHE_STAMPEDE("Report cache expires every second and nobody holds a lock"),
    LOCK_CONTENTION("Checkout updates stock inside one global synchronized block"),
    RATE_LIMIT("API answers 429 above N requests per second");

    private final String description;

    Fault(String description) {
        this.description = description;
    }

    public String key() {
        return name().toLowerCase();
    }

    public String description() {
        return description;
    }

    public static Optional<Fault> fromKey(String key) {
        return Arrays.stream(values()).filter(f -> f.key().equalsIgnoreCase(key)).findFirst();
    }
}
