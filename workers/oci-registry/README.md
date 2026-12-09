# frostdev OCI Registry Worker (`registry.frostdev.io`)

Cloudflare Worker implementing the OCI Distribution Spec v2.1+ backed by Cloudflare R2, designed for distributing Kiln server container images (`registry.frostdev.io/kiln/server:latest`) with zero egress fees via R2 redirects or direct streaming.

## Features

- **OCI Distribution Spec v2.1+ compatible** with `docker`, `docker buildx`, `podman`, `containerd`, Unraid, and Portainer.
- **Anonymous public pulls** for allowlisted repositories (`ALLOWED_REPO_PREFIXES = "kiln/"`).
- **Authenticated pushes and real `docker login` / `podman login` handshake** via OCI/Docker v2 Bearer token auth (`/_registry/token`), HTTP Basic auth, or static `REGISTRY_PUSH_TOKEN` Bearer tokens, validated with HMAC-SHA-256 and constant-time comparison. Anonymous pulls receive scoped read-only pull tokens (or direct anonymous read access on allowlisted repos) without `docker login`.
- **Zero-egress blob reads**: redirects `GET /v2/<name>/blobs/<digest>` with `307 Temporary Redirect` to `R2_PUBLIC_BASE_URL` when configured, while serving `HEAD` directly from `R2.head()`. Falls back to streaming from R2 with `206 Partial Content` HTTP `Range` support when `R2_PUBLIC_BASE_URL` is empty.
- **R2-compliant chunked uploads**: coalesces arbitrary `PATCH` chunk sizes into uniform `8 MiB` R2 multipart parts (satisfying R2's strict rule that all non-trailing parts have identical size >= `5 MiB`), verifies incremental SHA-256 across requests, and rejects digest mismatches before committing to `blobs/sha256/<hex>`.
- **Cross-repository blob mounting** (`POST ?mount=<digest>&from=<repo>`) and monolithic `POST ?digest=...` uploads.
- **Manifests & indexes**: Docker v2 schema 2 manifests, Docker manifest lists, OCI image manifests, and OCI image indexes, verifying all referenced config, layer, and child manifest digests.
- **Orphan upload cleanup**: Cloudflare Cron Trigger (`0 */6 * * *`) and authenticated `POST /_registry/cleanup` abort and delete abandoned uploads older than 24 hours.

## Cloudflare Setup

1. Create the R2 buckets (or reuse `kiln-downloads` with `R2_KEY_PREFIX = "oci/"`):

   ```sh
   npx wrangler r2 bucket create kiln-oci-registry
   npx wrangler r2 bucket create kiln-oci-registry-preview
   ```

2. (Recommended) Enable zero-egress blob redirects:
   - Attach a custom domain (for example `registry-blobs.frostdev.io`) to the `kiln-oci-registry` R2 bucket in the Cloudflare dashboard.
   - Set `R2_PUBLIC_BASE_URL = "https://registry-blobs.frostdev.io"` in `wrangler.toml`.
   - If sharing the existing `kiln-downloads` bucket (`https://dl.frostdev.io`), set `bucket_name = "kiln-downloads"`, `R2_PUBLIC_BASE_URL = "https://dl.frostdev.io"`, and `R2_KEY_PREFIX = "oci/"` so OCI objects stay isolated under `oci/`.

3. Configure secrets (never commit tokens to `wrangler.toml`):

   ```sh
   cd workers/oci-registry
   npx wrangler secret put REGISTRY_PUSH_TOKEN
   # Optional: restrict Basic auth username (for example "kiln")
   npx wrangler secret put REGISTRY_PUSH_USER
   ```

4. Deploy the Worker (`registry.frostdev.io` custom domain in `wrangler.toml`):

   ```sh
   npm ci
   npm run check
   npx wrangler deploy
   ```

## Caching, Compression, and Limits Notes

- **Cloudflare Cache & Compression**: Blobs are served with `Content-Type: application/octet-stream` and `Cache-Control: public, max-age=31536000, immutable`. Do not add Cloudflare Rules that force gzip/brotli on `registry-blobs.frostdev.io` or `/v2/*/blobs/*`, as changing transfer encoding or entity length breaks digest verification and byte `Range` requests.
- **Per-request upload size**: On Cloudflare Workers Free/Pro plans, Cloudflare enforces a 100 MB limit per single HTTP request body (`200 MB` on Business). Standard `docker push` / `buildx` with layers under 100 MB or chunked uploads works within this limit; for single-PATCH layers over 100 MB, split into smaller image layers or use a chunking OCI client (`skopeo` / `crane` / chunked `PATCH`).
- **R2 CORS (if queried from browsers)**: For browser-based UI inspection, add a CORS policy on the public blob bucket allowing `GET` and `HEAD` from `https://frostdev.io` with exposed headers `Content-Length`, `Content-Range`, and `Docker-Content-Digest`.

## Verification Commands

```sh
# Local checks
npm run check

# v2 auth challenge ping (401 Bearer challenge) and authenticated ping (200 OK)
curl -i https://registry.frostdev.io/v2/
curl -i -u kiln:"$REGISTRY_PUSH_TOKEN" https://registry.frostdev.io/v2/

# Authenticated login, build/push, and anonymous pull
docker login registry.frostdev.io -u kiln -p "$REGISTRY_PUSH_TOKEN"
docker tag local/kiln-server:latest registry.frostdev.io/kiln/server:latest
docker push registry.frostdev.io/kiln/server:latest

docker logout registry.frostdev.io
docker pull registry.frostdev.io/kiln/server:latest
```
