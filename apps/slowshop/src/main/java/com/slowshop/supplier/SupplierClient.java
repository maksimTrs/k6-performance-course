package com.slowshop.supplier;

import com.slowshop.config.SlowShopProperties;
import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * HTTP client for the supplier service (the stub on port 8082).
 * Healthy: 300 ms connect + 800 ms read timeout, and the caller falls back to local data.
 * FAULT slow_supplier: the stub answers in 2-3 s AND this client waits for ever (no timeout).
 */
@Component
public class SupplierClient {
    private static final Logger log = LoggerFactory.getLogger(SupplierClient.class);

    public record Recommendation(long productId, List<Long> recommended) {}

    private final RestClient withTimeout;
    private final RestClient noTimeout;
    private final FaultRegistry faults;

    public SupplierClient(SlowShopProperties props, FaultRegistry faults, RestClient.Builder builder) {
        this.faults = faults;
        SimpleClientHttpRequestFactory safe = new SimpleClientHttpRequestFactory();
        safe.setConnectTimeout(300);
        safe.setReadTimeout(props.fault().supplierTimeoutMs());
        SimpleClientHttpRequestFactory unsafe = new SimpleClientHttpRequestFactory();
        unsafe.setConnectTimeout(300);
        unsafe.setReadTimeout(0); // 0 = wait for ever
        this.withTimeout = builder.clone().baseUrl(props.supplierUrl()).requestFactory(safe).build();
        this.noTimeout = builder.clone().baseUrl(props.supplierUrl()).requestFactory(unsafe).build();
    }

    public List<Long> recommendedIds(long productId) {
        RestClient client = faults.on(Fault.SLOW_SUPPLIER) ? noTimeout : withTimeout;
        try {
            Recommendation r = client.get().uri("/supplier/recommendations/{id}", productId)
                    .retrieve().body(Recommendation.class);
            return r == null || r.recommended() == null ? List.of() : r.recommended();
        } catch (RuntimeException e) {
            log.warn("Supplier call failed for product {}: {}", productId, e.getMessage());
            return List.of();
        }
    }

    /** Tells the stub to be slow or fast. Best effort: the shop must run even when the stub is down. */
    public void setSlow(boolean slow) {
        try {
            withTimeout.put().uri("/admin/slow").contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("enabled", slow)).retrieve().toBodilessEntity();
        } catch (RuntimeException e) {
            log.warn("Could not switch the supplier stub to slow={}: {}", slow, e.getMessage());
        }
    }
}
