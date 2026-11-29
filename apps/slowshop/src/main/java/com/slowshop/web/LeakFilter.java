package com.slowshop.web;

import com.slowshop.config.SlowShopProperties;
import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Collections;
import java.util.LinkedList;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * FAULT memory_leak: a "request audit log" kept in a static list that nobody ever trims.
 * Every /api request adds LEAK_BYTES (16 KB by default). Response times stay normal while the heap fills.
 * When it is full the JVM throws OutOfMemoryError. In the Docker setup it then exits
 * (-XX:+ExitOnOutOfMemoryError) and Docker starts a new one, with every fault off again.
 *
 * LEAK_CAP_PERCENT below 100 stops the leak at that share of the heap, for a demo that must not crash.
 */
@Component
@Order(20)
public class LeakFilter extends OncePerRequestFilter {
    private static final List<byte[]> AUDIT_LOG = Collections.synchronizedList(new LinkedList<>());
    private static final AtomicLong LEAKED_BYTES = new AtomicLong();

    private final FaultRegistry faults;
    private final int bytesPerRequest;
    private final long capBytes;

    public LeakFilter(FaultRegistry faults, SlowShopProperties props, MeterRegistry meters) {
        this.faults = faults;
        this.bytesPerRequest = props.fault().leakBytesPerRequest();
        this.capBytes = Runtime.getRuntime().maxMemory() / 100 * props.fault().leakCapPercent();
        Gauge.builder("slowshop.leak.bytes", LEAKED_BYTES, AtomicLong::get)
                .description("Bytes held by the memory_leak fault").baseUnit("bytes").register(meters);
    }

    public static void clear() {
        AUDIT_LOG.clear();
        LEAKED_BYTES.set(0);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (faults.on(Fault.MEMORY_LEAK) && LEAKED_BYTES.get() < capBytes) {
            AUDIT_LOG.add(new byte[bytesPerRequest]);
            LEAKED_BYTES.addAndGet(bytesPerRequest);
        }
        chain.doFilter(request, response);
    }
}
