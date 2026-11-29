package com.slowshop;

import static org.assertj.core.api.Assertions.assertThat;

import com.slowshop.config.SlowShopProperties;
import com.slowshop.config.SlowShopProperties.FaultTuning;
import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import com.slowshop.web.RateLimitFilter;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RateLimitFilterTest {
    private final SimpleMeterRegistry meters = new SimpleMeterRegistry();
    private final FaultRegistry faults = new FaultRegistry(meters);
    // rateLimitRps = 5; the other numbers do not matter here.
    private final SlowShopProperties props = new SlowShopProperties("s", "http://x", null,
            new FaultTuning(3, 1024, 75, 5, 800, 60, 3, 40, 2, 100));
    private final RateLimitFilter filter = new RateLimitFilter(faults, props, meters);

    private int call(String path) throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("GET", path), response, new MockFilterChain());
        return response.getStatus();
    }

    private int count429(String path, int calls) throws Exception {
        int rejected = 0;
        for (int i = 0; i < calls; i++) {
            if (call(path) == 429) {
                rejected++;
            }
        }
        return rejected;
    }

    @Test
    void nothingIsLimitedWhileTheFaultIsOff() throws Exception {
        assertThat(count429("/api/products", 50)).isZero();
    }

    @Test
    void above5PerSecondTheApiAnswers429() throws Exception {
        faults.set(Fault.RATE_LIMIT, true);
        // 50 calls take a few milliseconds, so they fall into one or two one-second windows: at most 10 pass.
        assertThat(count429("/api/products", 50)).isGreaterThanOrEqualTo(40);
        assertThat(meters.get("slowshop.rate.limited").counter().count()).isGreaterThanOrEqualTo(40);
    }

    @Test
    void adminAndHealthAreNeverLimited() throws Exception {
        faults.set(Fault.RATE_LIMIT, true);
        assertThat(count429("/admin/faults", 50)).isZero();
        assertThat(count429("/health", 50)).isZero();
    }
}
