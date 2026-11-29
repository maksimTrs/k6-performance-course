// Three ways to hand out test data, as three small functions with honest names.
import { DataExhaustedError } from '../errors.ts';

// ---
// 1. Shared, read-only data (categories, search words): everyone may use the
//    same record. Going round in a circle is fine, and we say so in the name.


// ---
// 2. Exclusive data (a user account with its own cart): one owner each.
//    When the list runs out we STOP, loudly. We never go round again, because
//    two owners of one cart would quietly corrupt each other's orders.
//    offset and length give each scenario or machine its own slice.


// ---
// 3. Generated keys, for things the test creates: run, machine, scenario and
//    iteration together are unique, and tell you exactly where a record came from.
