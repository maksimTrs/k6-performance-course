package com.slowshop;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.slowshop.auth.JwtService;
import com.slowshop.config.SlowShopProperties;
import org.junit.jupiter.api.Test;

class JwtServiceTest {
    private static JwtService service(String secret) {
        return new JwtService(new SlowShopProperties(secret, "http://localhost:8082", null, null), new ObjectMapper());
    }

    @Test
    void aTokenWeIssuedGivesBackTheUserId() {
        JwtService jwt = service("secret-one");
        assertThat(jwt.verify(jwt.issue(42, "user42@example.test"))).contains(42L);
    }

    @Test
    void aTokenSignedWithAnotherSecretIsRejected() {
        String token = service("secret-one").issue(42, "user42@example.test");
        assertThat(service("secret-two").verify(token)).isEmpty();
    }

    @Test
    void aChangedPayloadIsRejected() {
        JwtService jwt = service("secret-one");
        String[] parts = jwt.issue(42, "user42@example.test").split("\\.");
        String forged = parts[0] + "." + parts[1].substring(0, parts[1].length() - 2) + "AA." + parts[2];
        assertThat(jwt.verify(forged)).isEmpty();
        assertThat(jwt.verify("not-a-token")).isEmpty();
    }
}
