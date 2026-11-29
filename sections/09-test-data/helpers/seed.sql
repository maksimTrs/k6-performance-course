-- Seeding lesson: the same seed as 08_seed_database.js, as plain SQL for psql.
-- Run: docker exec -i k6course-seed-pg psql -U postgres -d shop -v customers=100000 < helpers/seed.sql
-- generate_series builds the rows INSIDE the database: one statement, no network round trips.
CREATE TABLE IF NOT EXISTS customers (
  id         integer PRIMARY KEY,
  email      text NOT NULL,
  city       text NOT NULL,
  created_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id          bigint PRIMARY KEY,
  customer_id integer NOT NULL,
  status      text NOT NULL,
  total_cents integer NOT NULL,
  created_at  timestamptz NOT NULL
);
TRUNCATE orders, customers;

INSERT INTO customers (id, email, city, created_at)
SELECT g, 'customer' || g || '@example.test',
       (ARRAY['Lisbon','Austin','Pune','Osaka','Lagos'])[1 + g % 5],
       now() - (g % 730) * interval '1 day'
FROM generate_series(1, :customers) AS g;

-- 20 orders per customer on average, spread unevenly: a few customers order a lot.
INSERT INTO orders (id, customer_id, status, total_cents, created_at)
SELECT g,
       1 + floor(power(random(), 2) * :customers)::int,
       (ARRAY['paid','paid','paid','shipped','shipped','cancelled'])[1 + g % 6],
       500 + (g * 37) % 9500,
       now() - (random() * 365) * interval '1 day'
FROM generate_series(1, :customers * 20) AS g;

ANALYZE customers;
ANALYZE orders;
SELECT (SELECT count(*) FROM customers) AS customers, (SELECT count(*) FROM orders) AS orders;
