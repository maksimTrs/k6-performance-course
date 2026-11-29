package com.slowshop.product;

import com.slowshop.auth.AuthInterceptor;
import com.slowshop.config.SlowShopProperties;
import com.slowshop.fault.Fault;
import com.slowshop.fault.FaultRegistry;
import com.slowshop.product.Product.Review;
import com.slowshop.supplier.SupplierClient;
import com.slowshop.web.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProductController {
    public record ProductPage(List<Product> items, int page, int size, long total) {}
    public record ReviewRequest(@Min(1) @Max(5) int rating, @NotBlank String text) {}

    private final ProductRepository products;
    private final SupplierClient supplier;
    private final FaultRegistry faults;
    private final int starveSleepMs;
    /** A deliberately tiny pool. Only the thread_starve fault sends work to it. */
    private final ExecutorService pricingPool;

    public ProductController(ProductRepository products, SupplierClient supplier, FaultRegistry faults, SlowShopProperties props) {
        this.products = products;
        this.supplier = supplier;
        this.faults = faults;
        this.starveSleepMs = props.fault().starveSleepMs();
        AtomicInteger n = new AtomicInteger();
        this.pricingPool = Executors.newFixedThreadPool(props.fault().starveThreads(), r -> {
            Thread t = new Thread(r, "pricing-worker-" + n.incrementAndGet());
            t.setDaemon(true);
            return t;
        });
    }

    /** Pages start at 1. `size` is capped at 100. */
    @GetMapping("/api/products")
    public ProductPage list(@RequestParam(defaultValue = "1") int page,
                            @RequestParam(defaultValue = "20") int size,
                            @RequestParam(required = false) String category,
                            @RequestParam(required = false) String q) {
        int p = Math.max(page, 1);
        int s = Math.min(Math.max(size, 1), 100);
        int offset = (p - 1) * s;
        long total = products.count(category, q);

        List<Product> items;
        if (faults.on(Fault.N_PLUS_ONE)) {
            // FAULT n_plus_one: 1 query for the page, then 1 more query for EVERY row on it.
            items = new ArrayList<>();
            for (Product row : products.pagePlain(category, q, s, offset)) {
                List<Review> reviews = products.reviewsOf(row.id());
                Double avg = reviews.isEmpty() ? null
                        : ProductRepository.roundedRating(reviews.stream().mapToInt(Review::rating).average().orElse(0));
                items.add(row.withRating(avg, reviews.size()));
            }
        } else {
            items = products.pageWithRatings(category, q, s, offset);
        }
        return new ProductPage(items, p, s, total);
    }

    @GetMapping("/api/products/{id}")
    public Product get(@PathVariable long id) {
        if (faults.on(Fault.THREAD_STARVE)) {
            // FAULT thread_starve: every request queues for one of 2 worker threads,
            // and each worker blocks in sleep(). CPU stays idle while latency climbs.
            try {
                pricingPool.submit(() -> {
                    Thread.sleep(starveSleepMs);
                    return null;
                }).get();
            } catch (Exception e) {
                Thread.currentThread().interrupt();
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "price check interrupted");
            }
        }
        Product product = products.findById(id).orElseThrow(() -> ApiException.notFound("product"));
        List<Review> reviews = products.reviewsOf(id);
        Double avg = reviews.isEmpty() ? null
                : ProductRepository.roundedRating(reviews.stream().mapToInt(Review::rating).average().orElse(0));
        List<Review> latest = reviews.size() > 20 ? reviews.subList(0, 20) : reviews;
        return product.withRating(avg, reviews.size()).withReviews(latest);
    }

    /** Asks the supplier service which products go with this one, then loads them. */
    @GetMapping("/api/products/{id}/recommendations")
    public List<Product> recommendations(@PathVariable long id) {
        if (!products.exists(id)) {
            throw ApiException.notFound("product");
        }
        List<Long> ids = supplier.recommendedIds(id);
        List<Product> found = ids.isEmpty() ? List.of() : products.findByIds(ids);
        // Fallback when the supplier is down or timed out: same category, straight from our own database.
        return found.isEmpty() ? products.sameCategory(id, 5) : found;
    }

    @PostMapping("/api/products/{id}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public Review addReview(@PathVariable long id, @Valid @RequestBody ReviewRequest req,
                            @RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        if (!products.exists(id)) {
            throw ApiException.notFound("product");
        }
        return products.addReview(id, userId, req.rating(), req.text());
    }
}
