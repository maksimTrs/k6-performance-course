package com.slowshop.report;

import com.slowshop.report.ReportService.Report;
import com.slowshop.report.ReportService.Result;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ReportController {
    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    /**
     * `days` is 1..365, default 30. The X-Cache header says HIT or MISS.
     * `fresh=true` skips the cache and always runs the heavy query (what a nightly job would ask for).
     */
    @GetMapping("/api/reports/top-products")
    public ResponseEntity<Report> topProducts(@RequestParam(defaultValue = "30") int days,
                                              @RequestParam(defaultValue = "false") boolean fresh) {
        Result r = reports.topProducts(Math.min(Math.max(days, 1), 365), fresh);
        return ResponseEntity.ok().header("X-Cache", r.cacheHit() ? "HIT" : "MISS").body(r.report());
    }
}
