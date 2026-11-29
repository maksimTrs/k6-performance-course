// Demo: the six test types as six load shapes, in one run
// Run:  k6 run -o opentelemetry --tag testid=shapes 07_test_types_shapes.js
// Six scenarios run one after the other against QuickPizza. Each one has the shape of a
// test type, scaled down so you can see all six in about nine minutes.
// Real tests last minutes to hours; the shape is what matters here.

// --- keep
// Imports and settings. They are already in the start file.
import http from 'k6/http';
import { sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

// ---
// One user action, shared by every scenario: ask for a quote, then think for half a second.
// Only the number of users, or the arrival rate, changes from one shape to the next.


// ---
// The six shapes. startTime puts them one after the other, so each has its own stretch of time.
