# secrets/

`local.secrets.example` is a template with throwaway values for the local QuickPizza.

```
cp secrets/local.secrets.example secrets/local.secrets     # git-ignored
k6 run --secret-source=file=secrets/local.secrets 07_secrets.js
```

Format rules of the k6 `file` secret source (verified on k6 v2.4.0):
- one `name=value` per line
- **no comment lines**: a line starting with `#` fails with `parsing "...", needs =`, and a
  comment that happens to contain `=` is silently read as a secret
- no quotes around the value; everything after the first `=` is the value

Real secrets never go in the repository. Only `*.example` files are committed.
