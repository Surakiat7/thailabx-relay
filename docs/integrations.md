# Future integrations

Nothing on this page is built. Each item needs separate approval.

## Supabase

- Add a repository that implements `WorkspaceRepository`, then allow `NEXT_PUBLIC_RELAY_MODE=supabase`. That value stops the build today.
- Turn on Row Level Security for every table. Check workspace membership in each policy.
- Save a change, its notification and its email outbox row in one transaction.

## Google sign-in

- Use Supabase Auth with the callback in [infrastructure-setup.md](infrastructure-setup.md).
- After sign-in, accept only internal return paths from an allowlist.
- Signing in to Relay does not give access to Claude, ChatGPT or Gemini accounts.

## Resend

- Send from a server-only worker. Require a signed-in owner, `EMAIL_MODE=resend`, a verified sender, a key and exactly one valid recipient.
- Read the recipient from server configuration. Ignore any address in a request.
- Claim outbox rows with an expiring lease and use the row ID as the idempotency key.
- Retry temporary failures for up to 24 hours and respect `Retry-After`. Record a provider ID as accepted, not delivered.
- Do not send old demo events when email is turned on.

## AI providers

- Write one `ModelAdapter` per provider and keep keys on the server.
- An account label in Relay does not prove API access.

## Model Context Protocol

- Relay acts as the host, with one client per server.
- Use Streamable HTTP for remote servers. Local tools need a separately authorized companion app that uses standard input and output.
- A website cannot start a program on someone's computer.
- Check the current [architecture](https://modelcontextprotocol.io/docs/learn/architecture) and [transports](https://modelcontextprotocol.io/specification/latest/basic/transports) before building.
