package com.slowshop.web;

import com.slowshop.config.SlowShopProperties;
import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * FAULT rate_limit: one counter for the whole API, reset every second.
 * Request number N+1 inside the same second gets 429 with a Retry-After header.
 */
@Component
@Order(10)
public class RateLimitFilter extends OncePerRequestFilter {
    private final FaultRegistry faults;
    private final int limitPerSecond;
    private final Counter rejected;

    private long windowSecond;
    private int countInWindow;

    public RateLimitFilter(FaultRegistry faults, SlowShopProperties props, MeterRegistry meters) {
        this.faults = faults;
        this.limitPerSecond = props.fault().rateLimitRps();
        this.rejected = Counter.builder("slowshop.rate.limited")
                .description("Requests answered with 429 by the rate_limit fault").register(meters);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/");
    }

    private synchronized boolean allow() {
        long now = System.currentTimeMillis() / 1000;
        if (now != windowSecond) {
            windowSecond = now;
            countInWindow = 0;
        }
        return ++countInWindow <= limitPerSecond;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (faults.on(Fault.RATE_LIMIT) && !allow()) {
            rejected.increment();
            response.setStatus(429);
            response.setHeader("Retry-After", "1");
            response.setContentType("application/json");
            response.getWriter().write("{\"status\":429,\"error\":\"rate limit exceeded: " + limitPerSecond + " requests per second\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
