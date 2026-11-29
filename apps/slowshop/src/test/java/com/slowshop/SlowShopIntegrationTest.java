package com.slowshop;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.zaxxer.hikari.HikariDataSource;
import java.util.Map;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Starts the whole app against a real Postgres and a real Redis in Docker (Testcontainers),
 * with a small data set, and walks through the shop the way a k6 script does.
 * The supplier is not started on purpose: recommendations must fall back to local data.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "slowshop.seed.products=200", "slowshop.seed.users=50", "slowshop.seed.orders=400", "slowshop.seed.reviews=300",
        "slowshop.supplier-url=http://localhost:1"})
class SlowShopIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @Container
    static GenericContainer<?> redis = new GenericContainer<>("redis:7").withExposedPorts(6379);

    @DynamicPropertySource
    static void redisProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", redis::getHost);
        registry.add("spring.data.redis.port", () -> redis.getMappedPort(6379));
    }

    @Autowired TestRestTemplate http;
    @Autowired JdbcTemplate jdbc;
    @Autowired DataSource dataSource;

    @AfterEach
    void allFaultsOff() {
        for (String name : http.getForObject("/admin/faults", JsonNode.class).properties().stream().map(Map.Entry::getKey).toList()) {
            switchFault(name, false);
        }
    }

    private HttpEntity<Object> json(Object body, String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.setBearerAuth(token);
        }
        return new HttpEntity<>(body, headers);
    }

    private String login(String email) {
        return http.postForObject("/api/auth/login", Map.of("email", email, "password", "Passw0rd!"), JsonNode.class)
                .get("token").asText();
    }

    private void switchFault(String name, boolean enabled) {
        ResponseEntity<JsonNode> res = http.exchange("/admin/faults/" + name, HttpMethod.PUT,
                json(Map.of("enabled", enabled), null), JsonNode.class);
        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(res.getBody().get("enabled").asBoolean()).isEqualTo(enabled);
    }

    @Test
    void healthAndSeedData() {
        assertThat(http.getForObject("/health", JsonNode.class).get("status").asText()).isEqualTo("ok");
        JsonNode page = http.getForObject("/api/products?page=1&size=10", JsonNode.class);
        assertThat(page.get("total").asInt()).isEqualTo(200);
        assertThat(page.get("items")).hasSize(10);
        assertThat(page.get("items").get(0).has("price")).isTrue();
    }

    @Test
    void registerLoginAddToCartCheckoutAndReadTheOrder() {
        ResponseEntity<JsonNode> created = http.postForEntity("/api/users",
                Map.of("email", "new.buyer@example.test", "password", "Passw0rd!", "name", "New Buyer"), JsonNode.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(http.postForEntity("/api/users",
                Map.of("email", "new.buyer@example.test", "password", "Passw0rd!", "name", "Again"), JsonNode.class)
                .getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        String token = login("new.buyer@example.test");

        assertThat(http.getForEntity("/api/cart", JsonNode.class).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        ResponseEntity<JsonNode> cart = http.exchange("/api/cart/items", HttpMethod.POST,
                json(Map.of("productId", 5, "qty", 2), token), JsonNode.class);
        assertThat(cart.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        http.exchange("/api/cart/items", HttpMethod.POST, json(Map.of("productId", 6, "qty", 1), token), JsonNode.class);
        assertThat(http.exchange("/api/cart/items/6", HttpMethod.DELETE, json(null, token), Void.class).getStatusCode())
                .isEqualTo(HttpStatus.NO_CONTENT);
        JsonNode view = http.exchange("/api/cart", HttpMethod.GET, json(null, token), JsonNode.class).getBody();
        assertThat(view.get("items")).hasSize(1);

        Integer stockBefore = jdbc.queryForObject("SELECT stock FROM products WHERE id = 5", Integer.class);
        ResponseEntity<JsonNode> order = http.exchange("/api/orders", HttpMethod.POST, json(Map.of(), token), JsonNode.class);
        assertThat(order.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(order.getBody().get("status").asText()).isEqualTo("PAID");
        assertThat(order.getBody().get("total").decimalValue()).isEqualByComparingTo(view.get("total").decimalValue());
        assertThat(jdbc.queryForObject("SELECT stock FROM products WHERE id = 5", Integer.class)).isEqualTo(stockBefore - 2);

        long id = order.getBody().get("id").asLong();
        JsonNode read = http.exchange("/api/orders/" + id, HttpMethod.GET, json(null, token), JsonNode.class).getBody();
        assertThat(read.get("items")).hasSize(1);
        JsonNode list = http.exchange("/api/orders?page=1", HttpMethod.GET, json(null, token), JsonNode.class).getBody();
        assertThat(list.get("total").asInt()).isEqualTo(1);

        // The cart is empty after checkout, so a second checkout is a client error, not a server error.
        assertThat(http.exchange("/api/orders", HttpMethod.POST, json(Map.of(), token), JsonNode.class).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
        // Another user must not see this order.
        assertThat(http.exchange("/api/orders/" + id, HttpMethod.GET, json(null, login("user1@example.test")), JsonNode.class)
                .getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void productPageReviewsAndRecommendationsFallBackWhenTheSupplierIsDown() {
        String token = login("user2@example.test");
        assertThat(http.exchange("/api/products/7/reviews", HttpMethod.POST,
                json(Map.of("rating", 4, "text", "Good"), token), JsonNode.class).getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode product = http.getForObject("/api/products/7", JsonNode.class);
        assertThat(product.get("reviews").get(0).get("text").asText()).isEqualTo("Good");
        assertThat(http.getForEntity("/api/products/999999", JsonNode.class).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);

        JsonNode recommended = http.getForObject("/api/products/7/recommendations", JsonNode.class);
        assertThat(recommended.isArray()).isTrue();
        assertThat(recommended).isNotEmpty();
    }

    @Test
    void nPlusOneChangesTheQueriesButNotTheAnswer() {
        JsonNode healthy = http.getForObject("/api/products?page=2&size=25", JsonNode.class);
        switchFault("n_plus_one", true);
        JsonNode faulty = http.getForObject("/api/products?page=2&size=25", JsonNode.class);
        assertThat(faulty).isEqualTo(healthy);
    }

    @Test
    void missingIndexReallyDropsAndRestoresTheIndex() {
        String sql = "SELECT count(*) FROM pg_indexes WHERE indexname = 'idx_orders_user_id'";
        assertThat(jdbc.queryForObject(sql, Integer.class)).isEqualTo(1);
        switchFault("missing_index", true);
        assertThat(jdbc.queryForObject(sql, Integer.class)).isZero();
        switchFault("missing_index", false);
        assertThat(jdbc.queryForObject(sql, Integer.class)).isEqualTo(1);
    }

    @Test
    void smallPoolResizesTheLiveConnectionPool() {
        HikariDataSource pool = (HikariDataSource) dataSource;
        int normal = pool.getMaximumPoolSize();
        switchFault("small_pool", true);
        assertThat(pool.getMaximumPoolSize()).isEqualTo(3);
        switchFault("small_pool", false);
        assertThat(pool.getMaximumPoolSize()).isEqualTo(normal);
    }

    @Test
    void reportIsCachedAndFreshSkipsTheCache() {
        assertThat(http.getForEntity("/api/reports/top-products?days=90", JsonNode.class).getHeaders().getFirst("X-Cache")).isEqualTo("MISS");
        assertThat(http.getForEntity("/api/reports/top-products?days=90", JsonNode.class).getHeaders().getFirst("X-Cache")).isEqualTo("HIT");
        assertThat(http.getForEntity("/api/reports/top-products?days=90&fresh=true", JsonNode.class).getHeaders().getFirst("X-Cache")).isEqualTo("MISS");
    }

    @Test
    void rateLimitAnswers429AndUnknownFaultIs404() {
        switchFault("rate_limit", true);
        int rejected = 0;
        for (int i = 0; i < 150; i++) {
            if (http.getForEntity("/api/products/1", JsonNode.class).getStatusCode().value() == 429) {
                rejected++;
            }
        }
        assertThat(rejected).isGreaterThan(0);
        assertThat(http.exchange("/admin/faults/no_such_fault", HttpMethod.PUT, json(Map.of("enabled", true), null), JsonNode.class)
                .getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void resetClearsFaultsAndReseeds() {
        switchFault("thread_starve", true);
        jdbc.update("DELETE FROM products WHERE id > 100");
        JsonNode reset = http.postForObject("/admin/reset", null, JsonNode.class);
        assertThat(reset.get("status").asText()).isEqualTo("reset");
        assertThat(reset.get("faults").get("thread_starve").asBoolean()).isFalse();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM products", Integer.class)).isEqualTo(200);
    }

    @Test
    void openApiDocumentListsTheContract() {
        JsonNode paths = http.getForObject("/v3/api-docs", JsonNode.class).get("paths");
        assertThat(paths.has("/api/products")).isTrue();
        assertThat(paths.has("/api/orders")).isTrue();
        assertThat(paths.has("/admin/faults/{name}")).isTrue();
    }
}
