# Experimental HTTP/2 support for local development (frontend dev server and backend)

> Template: 💡 Suggest a change (`.github/ISSUE_TEMPLATE/03_suggestion.yaml`)
> Labels: `type:suggestion`, `needs:triage`

## 🔎 Search Terms

```
http2, http/2, spdy, HTTP2 server, allowHTTP1, createSecureServer, backend.https
```

Related earlier issues:

- #13142 "Add HTTP2 Server Support" (2022), closed by its author. Blockers named there: Express doesn't work with `node:http2`, `allowHTTP1` exists only on `createSecureServer`, and `spdy` is reported broken on Node > 15. A maintainer suggested `http2.createSecureServer({ allowHTTP1: true }, app)` whenever certificates are configured.
- #18454 "Review Possible support for `http2`" (2023), closed as stale. A maintainer suggested revisiting it once Node 20 is LTS.

## 🗃️ Project Area

Core Framework (backend), CLI Tooling (frontend dev server)

## 🔖 Need

When running Backstage locally over HTTP/1.1, the browser opens at most six connections per host. HTTP/2 multiplexes all requests over one connection. This would help developers with:

- **Dev server assets:** many unbundled or lazily compiled chunks, especially with `EXPERIMENTAL_LAZY_COMPILATION`, load in parallel instead of queueing.
- **Parallel backend calls:** pages that call several plugin APIs at once (catalog, permissions, entity cards) stop blocking each other.
- **Long-lived connections:** event streams, polling and other long-running requests no longer use up the connection pool and stall other requests.
- **Matching production:** many deployments serve HTTP/2 at their edge. Developing with HTTP/2 locally shows differences earlier.

This is for developers only. Production support is out of scope.

## 📝 Proposal

Add an experimental, opt-in HTTP/2 mode for the backend and for the frontend dev server.

**Backend (`@backstage/backend-defaults`)**

- New config option `backend.http2: true`. It requires `backend.https`, because browsers support HTTP/2 only over TLS. The existing generated self-signed certificate works for this.
- When the option is enabled, use `http2.createSecureServer({ allowHTTP1: true, ... })`. HTTP/1.1 clients keep working on the same port. When it's disabled, nothing changes.
- Mark the option as experimental and for development only in the config schema and docs.

**Frontend dev server (`@backstage/cli`)**

- Serve with `server: 'http2'` when HTTP/2 is enabled. Both `@rspack/dev-server` v2 and `webpack-dev-server` document this value, and the Rspack docs say it works with a self-signed certificate.
- How to enable it is open. Alternatives:
  - A separate `app.http2` option, mirroring `app.https`.
  - Enable it automatically when `backend.http2` is set and `app.baseUrl` uses `https:`.

**The Express blocker**

Express 4 and Express 5 don't support `node:http2` (expressjs/express#5462 is still open), and plugin routers receive Express `Handler`s through `HttpRouterService.use`. Alternatives:

1. **Backstage-owned request and response interfaces.** Introduce framework-agnostic interfaces for plugin HTTP handlers, with an Express adapter as the first implementation. This follows the frontend's router-agnostic routing with the `@backstage/frontend-adapter-react-router-v6` and `-v7` adapters. It also helps any future move away from Express, beyond HTTP/2.
2. **A compatibility shim.** Adapt the `node:http2` compatibility request and response objects so the existing Express app runs unchanged. This is less work, but it's fragile and specific to Express internals.
3. **Frontend only first.** Ship the dev-server part now, and add the backend part once option 1 or 2 is decided.

## 🔄 Alternatives

- **Front the dev setup with an HTTP/2 reverse proxy** (for example Caddy, nginx or Envoy). This needs no code change, but every developer has to run and configure an extra process. It also hides how Backstage itself behaves.
- **`spdy`.** Ruled out: it's reported broken on Node 15 and later, and webpack-dev-server is moving away from it.

## ❓ Open questions

- **Load balancers:** would talking HTTP/2 between a load balancer and Backstage help production at all? For example, with fewer upstream connections, or with gRPC through the proxy backend as in #13142. If so, should production move from out of scope to a follow-up?
- **Proxy backend:** does the proxy backend (`http-proxy-middleware`) handle incoming HTTP/2 requests correctly? See http-party/node-http-proxy#1237.
- **Cleartext HTTP/2:** is cleartext HTTP/2 (`h2c`) without TLS worth supporting? Browsers can't use it, and `allowHTTP1` isn't available without TLS.

## Are you willing to submit a PR?

<!-- TODO: pick one option from the template -->
