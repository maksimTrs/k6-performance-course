package com.slowshop.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.slowshop.config.SlowShopProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Service;

/** A minimal HS256 JSON Web Token: header.payload.signature. Enough for a demo shop. */
@Service
public class JwtService {
    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64D = Base64.getUrlDecoder();
    private static final String HEADER = B64.encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
    private static final long TTL_SECONDS = 24 * 3600;

    private final byte[] secret;
    private final ObjectMapper json;

    public JwtService(SlowShopProperties props, ObjectMapper json) {
        this.secret = props.jwtSecret().getBytes(StandardCharsets.UTF_8);
        this.json = json;
    }

    public String issue(long userId, String email) {
        try {
            long exp = Instant.now().getEpochSecond() + TTL_SECONDS;
            String payload = B64.encodeToString(json.writeValueAsBytes(Map.of("sub", String.valueOf(userId), "email", email, "exp", exp)));
            String signed = HEADER + "." + payload;
            return signed + "." + sign(signed);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** Returns the user id when the token is ours and not expired. */
    public Optional<Long> verify(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return Optional.empty();
            }
            String expected = sign(parts[0] + "." + parts[1]);
            if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8))) {
                return Optional.empty();
            }
            Map<?, ?> claims = json.readValue(B64D.decode(parts[1]), Map.class);
            long exp = ((Number) claims.get("exp")).longValue();
            if (exp < Instant.now().getEpochSecond()) {
                return Optional.empty();
            }
            return Optional.of(Long.parseLong((String) claims.get("sub")));
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        return B64.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }
}
