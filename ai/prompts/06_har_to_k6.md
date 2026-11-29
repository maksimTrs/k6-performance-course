# Prompt: HAR recording to k6

Input: `ai/samples/quickpizza-session.har`, 16 requests, made by `ai/samples/make_har.py` against the local
QuickPizza. A HAR from your own browser can contain cookies, tokens and personal data: read the lesson on data privacy before
you paste one into any AI tool.

```text
Convert ai/samples/quickpizza-session.har into a k6 script.

Do these four things and tell me what you did for each:
1. Noise: list the requests you dropped (static files) and the ones you kept, with the reason.
2. Correlation: find every value that the server created and a later request reused (tokens, ids). Show me a
   table: value, the response it came from, the requests that reuse it. Read each one from the live response;
   no recorded token or id may stay in the script.
3. Test data: find every value that must be different per user or per iteration (the username). Generate it.
4. Think time: use the gaps between the recorded requests as sleep, rounded, between the user's steps.

Rules: base URL from BASE_URL with the recorded host as default; one name tag per request (method + path);
groups for the three user steps; 3 VUs for 15 seconds; thresholds on failed requests, checks and the pizza request.

Proof: validate_script with stderr, then run_script. The run must show 0 failed checks on the SECOND iteration
of each VU, because that is where a replayed username or token breaks.
```

Deterministic baseline, no AI: `npx har-to-k6 ai/samples/quickpizza-session.har -o har-raw.js`. It replays the
recording exactly, including the recorded token and username, which is the starting point this prompt improves.
