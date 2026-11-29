package com.slowshop.admin;

import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import com.slowshop.seed.Seeder;
import com.slowshop.web.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Health check and the fault switchboard. No login: this is a training app, never expose it. */
@RestController
public class AdminController {
    public record FaultSwitch(@NotNull Boolean enabled) {}

    private final FaultRegistry faults;
    private final Seeder seeder;

    public AdminController(FaultRegistry faults, Seeder seeder) {
        this.faults = faults;
        this.seeder = seeder;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }

    @GetMapping("/admin/faults")
    public Map<String, Boolean> faults() {
        return faults.snapshot();
    }

    /** Describes every fault in words; the HTML admin page uses it. */
    @GetMapping("/admin/faults/info")
    public Map<String, String> info() {
        Map<String, String> out = new LinkedHashMap<>();
        for (Fault f : Fault.values()) {
            out.put(f.key(), f.description());
        }
        return out;
    }

    @PutMapping("/admin/faults/{name}")
    public Map<String, Object> set(@PathVariable String name, @Valid @RequestBody FaultSwitch body) {
        Fault fault = Fault.fromKey(name).orElseThrow(() -> ApiException.notFound("fault '" + name + "'"));
        faults.set(fault, body.enabled());
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("name", fault.key());
        out.put("enabled", faults.on(fault));
        out.put("faults", faults.snapshot());
        return out;
    }

    /** Clears every fault, wipes the data and seeds it again. Takes a few seconds. */
    @PostMapping("/admin/reset")
    public Map<String, Object> reset() {
        faults.clearAll();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("status", "reset");
        out.put("seeded", seeder.reseed());
        out.put("faults", faults.snapshot());
        return out;
    }
}
