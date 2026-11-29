// "AI-written" on purpose: this is the INPUT of the assignment, not an example to copy.
// It contains six of the eight mistakes from lesson 23.10. Find them before you run it.
//   k6 run ai_generated_ratings_test.js; echo "exit code: $?"
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 30,
  duration: '20s',
};

const users = JSON.parse(open('./users.json'));

export default function () {
  const user = users[0];
  const loginRes = http.post(
    'http://localhost:3333/api/users/token/login',
    JSON.stringify({ username: user.username, password: '12345678' }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(loginRes, { 'logged in': (r) => r.status === 200 });

  const headers = { 'Content-Type': 'application/json', Authorization: 'Token abcdef0123456789' };

  const pizzaRes = http.post('http://localhost:3333/api/pizza', JSON.stringify({}), { headers });
  check(pizzaRes, { 'got pizza': (r) => r.status === 200 });

  const ratingRes = http.post(
    'http://localhost:3333/api/ratings',
    JSON.stringify({ pizza_id: 1, stars: 5 }),
    { headers },
  );
  check(ratingRes, { 'rated': (r) => r.status === 201 });

  const ratingId = ratingRes.json('id');
  const getRes = http.get(`http://localhost:3333/api/ratings/${ratingId}`, { headers });
  check(getRes, { 'rating readable': (r) => r.status === 200 });
}
