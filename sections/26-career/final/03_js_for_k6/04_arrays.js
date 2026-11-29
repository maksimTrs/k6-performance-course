// JavaScript for k6: arrays and map, filter, reduce, find.
// Run: k6 run 04_arrays.js
import http from 'k6/http';

// --- keep
// Not typed on camera: a tiny run (this file teaches the language, not load) and the target.
export const options = { vus: 1, iterations: 1 };
const BASE_URL = 'http://localhost:3333';
const params = { headers: { Authorization: 'Token abcdef0123456789' } };

export default function () {
  // ---
  // Most API responses are a list inside an object. res.json('doughs')
  // goes straight to that list. Check it is an array before you use it.
  const res = http.get(`${BASE_URL}/api/doughs`, params);
  const doughs = res.json('doughs');
  console.log(Array.isArray(doughs), `${doughs.length} doughs`);

  // ---
  // map: same length, each item changed. Here: keep only the names.
  // filter: fewer items, the ones where the test returns true.
  const names = doughs.map((d) => d.name);
  const light = doughs.filter((d) => d.caloriesPerSlice <= 150);
  console.log(names.join(' | '));
  console.log('light:', light.map((d) => d.name).join(', '));

  // ---
  // find returns the first match or undefined. It does not throw.
  // The trap: using the result without checking it, then reading
  // a property of undefined and crashing the iteration.
  const thin = doughs.find((d) => d.name === 'Thin');
  const missing = doughs.find((d) => d.name === 'Cardboard');
  console.log(thin ? `Thin has id ${thin.ID}` : 'no Thin dough', '|', missing);

  // ---
  // reduce folds a list into one value: start at 0, add each item.
  // some / every answer yes-or-no questions about the whole list.
  const total = doughs.reduce((sum, d) => sum + d.caloriesPerSlice, 0);
  console.log('average calories:', (total / doughs.length).toFixed(1));
  console.log('any over 250?', doughs.some((d) => d.caloriesPerSlice > 250));
  console.log('all have a name?', doughs.every((d) => d.name.length > 0));

  // ---
  // Picking one item per iteration is the most common array job in a test.
  // Random pick for variety; modulo pick when each VU needs a fixed, repeatable item.
  // __VU and __ITER are numbers k6 gives every iteration.
  const randomDough = doughs[Math.floor(Math.random() * doughs.length)];
  const myDough = doughs[(__VU - 1) % doughs.length];
  console.log('random:', randomDough.name, '| fixed for this VU:', myDough.name, '| iter', __ITER);

  // ---
  // sort changes the array in place. Copy first with [...list] so the
  // original order is still there for the next step.
  const byCalories = [...doughs].sort((a, b) => b.caloriesPerSlice - a.caloriesPerSlice);
  console.log('heaviest:', byCalories[0].name, '| first in original:', doughs[0].name);
}
