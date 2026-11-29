package com.slowshop.product;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

/** One product. `description` and `reviews` are only filled on the product page. */
public record Product(long id, String name, BigDecimal price, String category, int stock,
                      Double rating, Integer reviewCount, String description, List<Review> reviews) {

    public record Review(long id, long userId, int rating, String text, OffsetDateTime createdAt) {}

    public Product withReviews(List<Review> reviews) {
        return new Product(id, name, price, category, stock, rating, reviewCount, description, reviews);
    }

    public Product withRating(Double rating, Integer reviewCount) {
        return new Product(id, name, price, category, stock, rating, reviewCount, description, reviews);
    }
}
