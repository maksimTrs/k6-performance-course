// a tiny k6 extension, written in Go.
// It adds CRC32, which k6/crypto does not have, and shows the whole shape of a
// JavaScript extension in one screen. It is compiled INTO k6 by xk6 (see 08_custom_binary.install.md).
package checksum

// --- keep
// The imports. Note the module path: k6 v2 moved to go.k6.io/k6/v2.
// An extension written for v1 imports go.k6.io/k6/js/modules and is NOT active in a v2 binary.
import (
	"hash/crc32"

	"go.k6.io/k6/v2/js/modules"
)

// ---
// init runs when the k6 binary starts, before any script is read.
// Register gives the module its import name. After this line a script can write
//   import checksum from 'k6/x/checksum';
// The name must start with k6/x/. That prefix is how k6 knows it is an extension.


// ---
// The type the script receives as the module object. It has no fields:
// this extension keeps no state, so it is safe to share between virtual users.
// An extension that DOES keep state per VU needs the larger "module instance"
// interface; start with this simple form.


// ---
// Every exported method (capital first letter) becomes a JavaScript function.
// k6 lower-cases the first letter: Crc32 in Go is checksum.crc32() in the script.
// Go types are converted for you: a JS string arrives as string, uint32 goes back as a number.


// ---
// A second method, returning the 8 hex characters that HTTP headers usually want.
// This is the real reason to write an extension: work that is slow or missing
// in JavaScript is done in compiled Go, once, for every virtual user.
