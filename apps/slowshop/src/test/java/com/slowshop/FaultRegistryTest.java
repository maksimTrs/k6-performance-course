package com.slowshop;

import static org.assertj.core.api.Assertions.assertThat;

import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class FaultRegistryTest {
    private final SimpleMeterRegistry meters = new SimpleMeterRegistry();
    private final FaultRegistry faults = new FaultRegistry(meters);

    @Test
    void everyFaultIsOffAtStart() {
        assertThat(faults.snapshot()).hasSize(9).containsOnlyKeys(
                "n_plus_one", "missing_index", "small_pool", "thread_starve", "memory_leak",
                "slow_supplier", "cache_stampede", "lock_contention", "rate_limit");
        assertThat(faults.snapshot().values()).containsOnly(false);
    }

    @Test
    void switchingAFaultTellsListenersOnceAndMovesTheGauge() {
        List<String> seen = new ArrayList<>();
        faults.onChange((fault, enabled) -> seen.add(fault.key() + "=" + enabled));

        faults.set(Fault.SMALL_POOL, true);
        faults.set(Fault.SMALL_POOL, true); // no change, so no second call
        assertThat(faults.on(Fault.SMALL_POOL)).isTrue();
        assertThat(meters.get("slowshop.fault.enabled").tag("fault", "small_pool").gauge().value()).isEqualTo(1.0);

        faults.clearAll();
        assertThat(seen).containsExactly("small_pool=true", "small_pool=false");
        assertThat(faults.on(Fault.SMALL_POOL)).isFalse();
    }

    @Test
    void faultNamesAreLookedUpByTheirContractName() {
        assertThat(Fault.fromKey("cache_stampede")).contains(Fault.CACHE_STAMPEDE);
        assertThat(Fault.fromKey("no_such_fault")).isEmpty();
    }
}
