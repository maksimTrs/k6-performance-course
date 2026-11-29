// The blueprint, written as types.
// Every other file in the framework agrees on these shapes. They contain no
// application names: the framework never knows what a "cart" or a "pizza" is.

// ---
// The five test profiles we support. A profile name that is not in this list
// cannot be chosen anywhere in the code.


// ---
// What an application suite tells the framework about itself:
// its customer journeys, how often each one happens, and the endpoints it calls.
// The framework turns this into scenarios and gates. The suite owns the meaning.


// ---
// One environment file (config/environments/<name>.json): where each app lives,
// which hosts we are allowed to hit, and the budgets we must stay under.


// ---
// The checked settings for ONE run: the environment plus everything chosen at
// start-up (profile, rate, run id). Built once, frozen, then only read.


// ---
// The application's promises (service level objectives) and the evidence floor.
