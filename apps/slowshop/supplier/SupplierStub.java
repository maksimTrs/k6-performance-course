import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;

/**
 * The "supplier": a downstream service SlowShop depends on. One file, JDK only, no build tool.
 *
 *   GET /supplier/recommendations/{productId} -> {"productId":1,"recommended":[..5 ids..]}
 *   GET /admin/slow                           -> {"enabled":false}
 *   PUT /admin/slow   {"enabled":true}        -> answers take 2-3 s instead of 5-15 ms
 *   GET /health                               -> {"status":"ok"}
 *
 * SlowShop flips /admin/slow for you when you switch the slow_supplier fault.
 */
public class SupplierStub {
    private static final AtomicBoolean SLOW = new AtomicBoolean(false);
    private static final AtomicLong REQUESTS = new AtomicLong();

    public static void main(String[] args) throws IOException {
        int port = Integer.parseInt(System.getenv().getOrDefault("SUPPLIER_PORT", "8082"));
        long productCount = Long.parseLong(System.getenv().getOrDefault("PRODUCT_COUNT", "10000"));

        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 1024);
        // One virtual thread per request: a sleeping request costs almost nothing here,
        // so the stub itself never becomes the bottleneck. The caller's threads are what pile up.
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        server.createContext("/health", ex -> send(ex, 200, "{\"status\":\"ok\"}"));

        server.createContext("/admin/slow", ex -> {
            if ("PUT".equals(ex.getRequestMethod()) || "POST".equals(ex.getRequestMethod())) {
                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8).replace(" ", "");
                SLOW.set(body.contains("\"enabled\":true"));
                System.out.println("supplier slow mode -> " + SLOW.get());
            }
            send(ex, 200, "{\"enabled\":" + SLOW.get() + ",\"requests\":" + REQUESTS.get() + "}");
        });

        server.createContext("/supplier/recommendations/", ex -> {
            REQUESTS.incrementAndGet();
            long id;
            try {
                String path = ex.getRequestURI().getPath();
                id = Long.parseLong(path.substring(path.lastIndexOf('/') + 1));
            } catch (NumberFormatException e) {
                send(ex, 400, "{\"error\":\"product id must be a number\"}");
                return;
            }
            ThreadLocalRandom rnd = ThreadLocalRandom.current();
            long delayMs = SLOW.get() ? rnd.nextLong(2000, 3001) : rnd.nextLong(5, 16);
            try {
                Thread.sleep(delayMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            StringBuilder ids = new StringBuilder();
            for (int k = 1; k <= 5; k++) {
                if (k > 1) {
                    ids.append(',');
                }
                ids.append(Math.floorMod(id * 7 + k * 131L, productCount) + 1);
            }
            ex.getResponseHeaders().add("X-Supplier-Delay-Ms", String.valueOf(delayMs));
            send(ex, 200, "{\"productId\":" + id + ",\"recommended\":[" + ids + "]}");
        });

        server.start();
        System.out.println("Supplier stub listening on " + port);
    }

    private static void send(HttpExchange ex, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().add("Content-Type", "application/json");
        ex.sendResponseHeaders(status, bytes.length);
        try (var out = ex.getResponseBody()) {
            out.write(bytes);
        }
    }
}
