package com.slowshop.auth;

import com.slowshop.web.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/** Protects cart, orders and review posting. Expects `Authorization: Bearer <token>`. */
@Component
public class AuthInterceptor implements HandlerInterceptor {
    public static final String USER_ID = "slowshop.userId";

    private final JwtService jwt;

    public AuthInterceptor(JwtService jwt) {
        this.jwt = jwt;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String path = request.getRequestURI();
        boolean needsAuth = path.startsWith("/api/cart") || path.startsWith("/api/orders")
                || (path.endsWith("/reviews") && "POST".equals(request.getMethod()));
        if (!needsAuth || "OPTIONS".equals(request.getMethod())) {
            return true;
        }
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "missing bearer token");
        }
        Long userId = jwt.verify(header.substring(7).trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "invalid or expired token"));
        request.setAttribute(USER_ID, userId);
        return true;
    }
}
