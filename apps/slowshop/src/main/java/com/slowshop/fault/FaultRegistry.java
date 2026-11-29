package com.slowshop.fault;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.BiConsumer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Holds the on/off state of every fault in memory. All faults are OFF after a restart.
 * Code asks `faults.on(Fault.X)` on the hot path; that is one volatile read.
 * Faults that need work when they flip (drop an index, resize the pool) register a listener.
 */
@Component
public class FaultRegistry {
    private static final Logger log = LoggerFactory.getLogger(FaultRegistry.class);

    private final Map<Fault, AtomicBoolean> state = new EnumMap<>(Fault.class);
    private final List<BiConsumer<Fault, Boolean>> listeners = new CopyOnWriteArrayList<>();

    public FaultRegistry(MeterRegistry meters) {
        for (Fault f : Fault.values()) {
            AtomicBoolean flag = new AtomicBoolean(false);
            state.put(f, flag);
            // slowshop_fault_enabled{fault="n_plus_one"} 0|1 : put it on a dashboard as an annotation.
            Gauge.builder("slowshop.fault.enabled", flag, b -> b.get() ? 1 : 0)
                    .tag("fault", f.key())
                    .description(f.description())
                    .register(meters);
        }
    }

    public boolean on(Fault fault) {
        return state.get(fault).get();
    }

    public void onChange(BiConsumer<Fault, Boolean> listener) {
        listeners.add(listener);
    }

    public synchronized void set(Fault fault, boolean enabled) {
        boolean before = state.get(fault).getAndSet(enabled);
        if (before == enabled) {
            return;
        }
        log.warn("FAULT {} -> {}", fault.key(), enabled ? "ON" : "OFF");
        for (BiConsumer<Fault, Boolean> l : listeners) {
            try {
                l.accept(fault, enabled);
            } catch (RuntimeException e) {
                log.error("Fault listener failed for {}", fault.key(), e);
            }
        }
    }

    public void clearAll() {
        for (Fault f : Fault.values()) {
            set(f, false);
        }
    }

    public Map<String, Boolean> snapshot() {
        Map<String, Boolean> out = new LinkedHashMap<>();
        for (Fault f : Fault.values()) {
            out.put(f.key(), on(f));
        }
        return out;
    }
}
