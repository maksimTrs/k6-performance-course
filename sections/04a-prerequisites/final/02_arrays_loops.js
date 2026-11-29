// Arrays and loops
// Run:  k6 run -q --summary-mode=disabled 02_arrays_loops.js

// --- keep
// Not typed on camera. One virtual user, one run of the default function.
export const options = { vus: 1, iterations: 1 };

// --- keep
// The same data QuickPizza's /api/doughs endpoint returns (we call the real
// endpoint in the JSON lesson). Note "ID" in capitals: that is the API's spelling.
const doughs = [
  { ID: 1, name: 'Thin', caloriesPerSlice: 100 },
  { ID: 2, name: 'Thick', caloriesPerSlice: 200 },
  { ID: 3, name: 'Stuffed', caloriesPerSlice: 300 },
];

export default function () {
  // ---
  // An array is an ordered list in square brackets. Positions start at 0.
  // .length is how many items there are, so the last one is at length - 1.
  const toppings = ['Pepperoni', 'Mushrooms', 'Olives'];
  console.log(toppings.length, 'toppings, first:', toppings[0], '| last:', toppings[toppings.length - 1]);

  // ---
  // The methods you will meet most: push adds at the end, includes asks
  // "is it in there?", join glues the items into one string.
  toppings.push('Basil');
  console.log(toppings.includes('Olives'), toppings.includes('Pineapple'));
  console.log(toppings.join(' | '));

  // ---
  // An array of objects is how APIs return lists, and how k6 describes the
  // shape of a load test: each stage is one object. Read it like a table.
  const stages = [
    { duration: '10s', target: 20 },
    { duration: '40s', target: 20 },
    { duration: '10s', target: 0 },
  ];
  console.log(`${stages.length} stages, the second holds ${stages[1].target} users for ${stages[1].duration}`);

  // ---
  // for...of walks through every item, one at a time. Use it when you need
  // the item and not its position. Most loops in the course look like this.
  for (const dough of doughs) {
    console.log(`  dough ${dough.ID}: ${dough.name}, ${dough.caloriesPerSlice} kcal`);
  }

  // ---
  // The classic for loop counts with an index. Use it when you need the
  // number: here, to send three requests and log each attempt.
  for (let i = 0; i < 3; i++) {
    console.log(`  attempt ${i + 1} of 3`);
  }

  // ---
  // Methods that take a small function and run it on every item:
  //   map     makes a new array from each item
  //   filter  keeps the items that pass
  //   find    gives the FIRST item that passes, or undefined
  //   some / every   "does any / do all pass?" - a true or false
  const names = doughs.map((d) => d.name);
  const light = doughs.filter((d) => d.caloriesPerSlice < 250);
  const stuffed = doughs.find((d) => d.name === 'Stuffed');
  const missing = doughs.find((d) => d.name === 'Gluten free');
  console.log(names.join(', '), '|', light.length, 'light |', stuffed.ID, '|', missing);
  console.log('all have calories?', doughs.every((d) => d.caloriesPerSlice > 0));

  // ---
  // The trap: find returns undefined when nothing matches, and
  // missing.name would then stop the script with a TypeError.
  // Check before you use it.
  if (missing === undefined) {
    console.log('no gluten free dough, skipping that step');
  }

  // ---
  // Picking an item. Math.random() gives a number from 0 up to (not
  // including) 1; times the length and rounded down, it is a valid position.
  // __VU is the number of the virtual user (1, 2, 3 ...). With % (the
  // remainder) every user gets a fixed item: user 4 of 3 items gets item 0.
  const randomDough = doughs[Math.floor(Math.random() * doughs.length)];
  const myDough = doughs[(__VU - 1) % doughs.length];
  console.log(`random: ${randomDough.name} | fixed for VU ${__VU}: ${myDough.name}`);
}
