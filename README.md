# Tree shaking an unused lazy initializer

Follow-up to [Rspack #17160](https://github.com/web-infra-dev/rspack/issues/17160) and [#8487](https://github.com/web-infra-dev/rspack/issues/8487). `input.js` uses a simplified version of the original dependency's `__esm(...)` helper. It does not contain any third-party assets.

```sh
npm ci
npm run repro
```

Requires Node.js 22.12 or newer. The script writes the bundles to `dist/`, verifies that all of them only print `online`, and reports whether `OFFLINE_PAYLOAD` is still present.

| Build | JS (bytes) | Gzip (bytes) | Offline payload retained? |
| --- | ---: | ---: | --- |
| Rspack 2.3.7, production defaults | 97 | 104 | Yes |
| Rollup 4.70.0, no minifier | 29 | 49 | No |
| Rollup 4.70.0, `treeshake: false`, no minifier | 280 | 190 | Yes |

Both optimized outputs drop the call to the offline initializer. Rollup also drops the object passed to the initializer factory, including its unused method body. The difference is visible without a minifier on the Rollup side.
