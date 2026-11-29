package com.slowshop.product;

import com.slowshop.product.Product.Review;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class ProductRepository {
    private static final RowMapper<Review> REVIEW = (rs, i) -> new Review(rs.getLong("id"), rs.getLong("user_id"),
            rs.getInt("rating"), rs.getString("text"), rs.getObject("created_at", OffsetDateTime.class));

    private final JdbcTemplate jdbc;

    public ProductRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static Product plain(ResultSet rs) throws SQLException {
        return new Product(rs.getLong("id"), rs.getString("name"), rs.getBigDecimal("price"),
                rs.getString("category"), rs.getInt("stock"), null, null, null, null);
    }

    private static String where(String category, String q, List<Object> args) {
        StringBuilder sql = new StringBuilder(" WHERE 1=1");
        if (category != null && !category.isBlank()) {
            sql.append(" AND category = ?");
            args.add(category);
        }
        if (q != null && !q.isBlank()) {
            sql.append(" AND name ILIKE ?");
            args.add("%" + q.trim() + "%");
        }
        return sql.toString();
    }

    public long count(String category, String q) {
        List<Object> args = new ArrayList<>();
        Long n = jdbc.queryForObject("SELECT count(*) FROM products" + where(category, q, args), Long.class, args.toArray());
        return n == null ? 0 : n;
    }

    /** The healthy way: ONE query returns the page with rating and review count already joined in. */
    public List<Product> pageWithRatings(String category, String q, int limit, int offset) {
        List<Object> args = new ArrayList<>();
        String sql = "SELECT p.id, p.name, p.price, p.category, p.stock, r.cnt, r.avg_rating "
                + "FROM (SELECT id, name, price, category, stock FROM products" + where(category, q, args)
                + " ORDER BY id LIMIT ? OFFSET ?) p "
                + "LEFT JOIN LATERAL (SELECT count(*) AS cnt, avg(rating) AS avg_rating FROM reviews WHERE product_id = p.id) r ON true "
                + "ORDER BY p.id";
        args.add(limit);
        args.add(offset);
        return jdbc.query(sql, (rs, i) -> plain(rs).withRating(roundedRating(rs.getObject("avg_rating")), rs.getInt("cnt")), args.toArray());
    }

    /** Page without ratings. The n_plus_one fault uses this and then asks for reviews row by row. */
    public List<Product> pagePlain(String category, String q, int limit, int offset) {
        List<Object> args = new ArrayList<>();
        String sql = "SELECT id, name, price, category, stock FROM products" + where(category, q, args) + " ORDER BY id LIMIT ? OFFSET ?";
        args.add(limit);
        args.add(offset);
        return jdbc.query(sql, (rs, i) -> plain(rs), args.toArray());
    }

    public List<Review> reviewsOf(long productId) {
        return jdbc.query("SELECT id, user_id, rating, text, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC", REVIEW, productId);
    }

    public Optional<Product> findById(long id) {
        List<Product> rows = jdbc.query("SELECT id, name, price, category, stock, description FROM products WHERE id = ?",
                (rs, i) -> new Product(rs.getLong("id"), rs.getString("name"), rs.getBigDecimal("price"),
                        rs.getString("category"), rs.getInt("stock"), null, null, rs.getString("description"), null), id);
        return rows.stream().findFirst();
    }

    public boolean exists(long id) {
        Boolean b = jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM products WHERE id = ?)", Boolean.class, id);
        return Boolean.TRUE.equals(b);
    }

    public List<Product> findByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Long[] arr = ids.toArray(new Long[0]);
        return jdbc.query("SELECT id, name, price, category, stock FROM products WHERE id = ANY(?) ORDER BY id",
                ps -> ps.setArray(1, ps.getConnection().createArrayOf("bigint", arr)), (rs, i) -> plain(rs));
    }

    public List<Product> sameCategory(long productId, int limit) {
        return jdbc.query("SELECT id, name, price, category, stock FROM products "
                + "WHERE category = (SELECT category FROM products WHERE id = ?) AND id <> ? ORDER BY id LIMIT ?",
                (rs, i) -> plain(rs), productId, productId, limit);
    }

    public Review addReview(long productId, long userId, int rating, String text) {
        return jdbc.queryForObject("INSERT INTO reviews(product_id, user_id, rating, text) VALUES (?,?,?,?) "
                + "RETURNING id, user_id, rating, text, created_at", REVIEW, productId, userId, rating, text);
    }

    static Double roundedRating(Object avg) {
        return avg == null ? null : Math.round(((Number) avg).doubleValue() * 10) / 10.0;
    }
}
