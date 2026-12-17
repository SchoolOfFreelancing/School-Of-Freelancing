# Auth.md — School Of Freelancing

Registration and authentication instructions for AI agents acting on behalf of a user
against `https://schooloffreelancing.com`.

This document is self-contained: an agent that reads only this file can discover the
authorization server, register itself, obtain a token, and call the API.

- **Resource:** `https://schooloffreelancing.com`
- **Protected resource metadata:** `https://schooloffreelancing.com/.well-known/oauth-protected-resource`
- **Authorization server metadata:** `https://schooloffreelancing.com/.well-known/oauth-authorization-server`
- **Protocol:** OAuth 2.1, authorization code with PKCE (S256)
- **Account requirement:** the user's email address must be verified before a token is issued

> **Read, do not assume.** Every endpoint, scope, and issuer value used below is published
> in the two metadata documents above. Fetch them at runtime and use the values you find.
> Never hardcode an endpoint, and never assume a scope exists because it appears in an
> example.

---

## 1. Discover the authorization server

Fetch the protected resource metadata:

    GET https://schooloffreelancing.com/.well-known/oauth-protected-resource

Read these fields from the response:

| Field | Use |
|---|---|
| `resource` | The canonical identifier of this API. Send it as the `resource` parameter where supported. |
| `authorization_servers` | Array of issuer identifiers. Take the first entry. |
| `scopes_supported` | The only scopes you may request. |
| `bearer_methods_supported` | How to present the token. `header` means `Authorization: Bearer <token>`. |

Then fetch the authorization server metadata:

    GET https://schooloffreelancing.com/.well-known/oauth-authorization-server

Read these fields from the response:

| Field | Use |
|---|---|
| `issuer` | Expected `iss` claim in tokens. Must match the `authorization_servers` entry. |
| `authorization_endpoint` | Where to send the user for consent (step 3). |
| `token_endpoint` | Where to exchange codes and refresh tokens (steps 4 and 6). |
| `registration_endpoint` | Where to register your client (step 2). |
| `scopes_supported` | Authoritative scope list. |
| `grant_types_supported` | Confirm `authorization_code` and `refresh_token` are present. |
| `code_challenge_methods_supported` | Confirm `S256` is present. |
| `token_endpoint_auth_methods_supported` | Choose your client auth method from this list. |

If `registration_endpoint` is absent, dynamic registration is not offered — stop and use
the human fallback in section 9.

---

## 2. Register your agent (dynamic client registration)

Register once per agent instance, then persist the returned `client_id`.

    POST <registration_endpoint from step 1>
    Content-Type: application/json

    {
      "client_name": "Your Agent Name",
      "client_uri": "https://your-agent.example",
      "redirect_uris": ["https://your-agent.example/callback"],
      "grant_types": ["authorization_code", "refresh_token"],
      "response_types": ["code"],
      "token_endpoint_auth_method": "none",
      "scope": "<subset of scopes_supported from step 1>"
    }

A successful registration returns `201 Created` with `client_id`, and — depending on the
`token_endpoint_auth_method` you requested — a `client_secret`, plus
`registration_access_token` and `registration_client_uri`.

Notes:

- `token_endpoint_auth_method: "none"` is correct for public clients (agents that cannot
  keep a secret). Use `client_secret_post` only if your agent runs server-side and can
  store `client_secret` securely.
- `redirect_uris` must be an exact match at authorization time. `https` is required except
  for `http://localhost` and `http://127.0.0.1` during development.
- Keep `registration_access_token` private. It is only used to read or update your own
  client registration at `registration_client_uri`.

---

## 3. Obtain user consent (authorization code + PKCE)

Generate a PKCE verifier and challenge:

    code_verifier  = 43-128 characters, unreserved URL-safe characters, cryptographically random
    code_challenge = BASE64URL( SHA256( ASCII(code_verifier) ) )   # no padding

Send the user's browser to the `authorization_endpoint` from step 1, with these query
parameters:

| Parameter | Value |
|---|---|
| `response_type` | `code` |
| `client_id` | From step 2 |
| `redirect_uri` | Exact match to a registered URI |
| `scope` | Space-separated subset of `scopes_supported` |
| `state` | Random CSRF token you generate and store |
| `code_challenge` | Computed above |
| `code_challenge_method` | `S256` |

The user signs in and approves the requested scopes. The authorization server redirects to
your `redirect_uri` with `?code=...&state=...`.

Verify that the returned `state` matches the value you sent. If it does not, abort.

If the user has not verified their email address, authorization fails with
`error=access_denied` and `error_description=email_verification_required`. Ask the user to
verify their email at `https://schooloffreelancing.com` and retry.

---

## 4. Exchange the code for a token

    POST <token_endpoint from step 1>
    Content-Type: application/x-www-form-urlencoded

    grant_type=authorization_code
    &code=<code from the redirect>
    &redirect_uri=<same redirect_uri used in step 3>
    &client_id=<client_id from step 2>
    &code_verifier=<your code_verifier>

The response contains `access_token`, `token_type`, `expires_in`, and usually
`refresh_token` and `scope`. Read `expires_in` from the response — do not assume a value.

Authorization codes are single-use and short-lived. Exchange immediately after receipt.

---

## 5. Call the API

Send the access token as a bearer token on every request:

    GET <API path>
    Authorization: Bearer <access_token>
    Accept: application/json

**Finding the API paths.** Do not guess them. Request the site root and read the `Link`
response header:

    GET https://schooloffreelancing.com/

The response advertises the following relations:

| `rel` | Meaning |
|---|---|
| `api-catalog` | Machine-readable catalog of available API endpoints |
| `service-desc` | Machine-readable service description |
| `service-doc` | Human-readable API documentation |
| `describedby` | General description document |

Fetch the `api-catalog` target first — it lists the endpoints you may call. Use
`service-desc` for schemas and `service-doc` for prose documentation.

An unauthenticated or expired request returns:

    HTTP/1.1 401 Unauthorized
    WWW-Authenticate: Bearer resource_metadata="https://schooloffreelancing.com/.well-known/oauth-protected-resource"

On `401`, re-read the protected resource metadata and restart at step 3. Do not retry the
same request with the same token.

---

## 6. Refresh the token

    POST <token_endpoint from step 1>
    Content-Type: application/x-www-form-urlencoded

    grant_type=refresh_token
    &refresh_token=<refresh_token from step 4>
    &client_id=<client_id from step 2>

Refresh before `expires_in` elapses rather than waiting for a `401`. If the refresh token
is rejected with `invalid_grant`, the grant has been revoked — restart at step 3.

---

## 7. Errors

| Error | Meaning | Action |
|---|---|---|
| `invalid_client` | `client_id` unknown or not registered | Re-run step 2 |
| `invalid_grant` | Code or refresh token expired, reused, or revoked | Restart at step 3 |
| `invalid_scope` | Requested scope not in `scopes_supported` | Re-read metadata, request a subset |
| `invalid_request` | Missing or malformed parameter, or `redirect_uri` mismatch | Check the exact `redirect_uri` |
| `access_denied` | User declined, or email unverified | Ask the user to approve / verify email |
| `unauthorized_client` | Client not permitted this grant type | Re-register with correct `grant_types` |

---

## 8. Related discovery documents

| Document | URL |
|---|---|
| Protected resource metadata | `/.well-known/oauth-protected-resource` |
| Authorization server metadata | `/.well-known/oauth-authorization-server` |
| A2A Agent Card | `/.well-known/agent-card.json` |
| Agent Skills Index | `/.well-known/agent-skills/index.json` |
| MCP Server Card | `/.well-known/mcp/server-card.json` |
| MCP Server descriptor | `/.well-known/mcp.json` |
| Web Bot Auth directory | `/.well-known/http-message-signatures-directory` |

---

## 9. Human fallback

If registration or authorization fails in a way this document does not cover, contact
`linuxguns@gmail.com` with the `client_id`, the failing request, and the full error
response.

## 10. Web Bot Auth for outbound agent requests

The site publishes its Web Bot Auth public key at
`https://schooloffreelancing.com/.well-known/http-message-signatures-directory`.
Worker outbound requests that identify as this site must be signed using the
matching Ed25519 private key and include `Signature-Agent`, `Signature-Input`,
and `Signature` headers. The Worker signing helper uses the site's canonical
origin as `Signature-Agent` and short-lived signatures.

The keypair is stored as Cloudflare Worker secrets, never in this repository:

- `WEB_BOT_AUTH_PRIVATE_JWK`: Ed25519 private JWK containing `d` and `x`.
- `WEB_BOT_AUTH_PUBLIC_JWK`: matching public JWK containing `kty`, `crv`, and `x` only.

Generate the pair with WebCrypto or another Ed25519/JWK tool, then set the
secrets for the production Worker. Verify the public directory contains exactly
the matching public key. Rotate keys by publishing both active public keys until
all clients have switched to the new private key, then remove the old pair.

Requests are not automatically signed unless the Worker code explicitly passes
them through the Web Bot Auth signing helper. Do not identify unrelated third
party or user initiated traffic as this site's bot traffic.

