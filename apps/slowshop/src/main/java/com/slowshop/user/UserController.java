package com.slowshop.user;

import com.slowshop.auth.JwtService;
import com.slowshop.web.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class UserController {
    /** Cost 6 keeps a login at a few milliseconds of CPU; real systems use 10 or more. */
    public static final BCryptPasswordEncoder HASHER = new BCryptPasswordEncoder(6);

    public record RegisterRequest(@NotBlank @Email String email, @NotBlank @Size(min = 6) String password, @NotBlank String name) {}
    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}
    public record UserResponse(long id, String email, String name) {}
    public record TokenResponse(String token) {}

    private final JdbcTemplate jdbc;
    private final JwtService jwt;

    public UserController(JdbcTemplate jdbc, JwtService jwt) {
        this.jdbc = jdbc;
        this.jwt = jwt;
    }

    @PostMapping("/api/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest req) {
        try {
            Long id = jdbc.queryForObject(
                    "INSERT INTO users(email, password_hash, name) VALUES (?,?,?) RETURNING id",
                    Long.class, req.email().toLowerCase(), HASHER.encode(req.password()), req.name());
            return new UserResponse(id, req.email().toLowerCase(), req.name());
        } catch (DuplicateKeyException e) {
            throw new ApiException(HttpStatus.CONFLICT, "email already registered");
        }
    }

    @PostMapping("/api/auth/login")
    public TokenResponse login(@Valid @RequestBody LoginRequest req) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, password_hash FROM users WHERE email = ?", req.email().toLowerCase());
        if (rows.isEmpty() || !HASHER.matches(req.password(), (String) rows.get(0).get("password_hash"))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "wrong email or password");
        }
        long id = ((Number) rows.get(0).get("id")).longValue();
        return new TokenResponse(jwt.issue(id, req.email().toLowerCase()));
    }
}
