package com.slowshop.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Everything tunable lives under the `slowshop:` key in application.yml. */
@ConfigurationProperties(prefix = "slowshop")
public record SlowShopProperties(String jwtSecret, String supplierUrl, Seed seed, FaultTuning fault) {

    public record Seed(int products, int users, int orders, int reviews) {}

    public record FaultTuning(
            int smallPoolSize,
            int leakBytesPerRequest,
            int leakCapPercent,
            int rateLimitRps,
            int supplierTimeoutMs,
            int reportCacheTtlSeconds,
            int stampedeTtlSeconds,
            int lockHoldMs,
            int starveThreads,
            int starveSleepMs) {}
}
