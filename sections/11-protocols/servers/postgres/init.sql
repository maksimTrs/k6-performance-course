-- Seed data for the SQL extension lesson (11.6).
CREATE TABLE pizzas (
  id        SERIAL PRIMARY KEY,
  name      TEXT NOT NULL,
  price     NUMERIC(6,2) NOT NULL,
  vegetarian BOOLEAN NOT NULL
);
CREATE TABLE orders (
  id         BIGSERIAL PRIMARY KEY,
  pizza_id   INT NOT NULL REFERENCES pizzas(id),
  customer   TEXT NOT NULL,
  quantity   INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO pizzas (name, price, vegetarian)
SELECT 'Pizza number ' || n, 6 + (n % 12), (n % 3 = 0)
FROM generate_series(1, 200) AS n;
INSERT INTO orders (pizza_id, customer, quantity)
SELECT 1 + (n % 200), 'seed-customer-' || (n % 500), 1 + (n % 4)
FROM generate_series(1, 200000) AS n;
-- No index on orders.customer on purpose: the lesson shows what a full scan costs under load.
