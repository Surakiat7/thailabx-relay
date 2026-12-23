# Integrations

Sign-in and storage are built. The rest of this page is a plan, and each item needs separate approval.

## Supabase sign-in and storage

`NEXT_PUBLIC_RELAY_MODE` picks the mode when the app is built. `demo` needs no other setting. `supabase` needs these:

| Name                                   | Value                                                        |
| -------------------------------------- | ------------------------------------------------------------ |
| `NEXT_PUBLIC_RELAY_MODE`               | `supabase`                                                   |
| `APP_ORIGIN`                           | The site's own address, such as `https://relay.thailabx.com` |
| `NEXT_PUBLIC_SUPABASE_URL`             | Project URL                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key. Secret and service keys are refused.        |

Set up a new Supabase project in this order:

1. Run each file in `supabase/migrations` in the SQL Editor.
2. Allow each person. Do not commit addresses.

   ```sql
   insert into private.allowed_members (email) values ('person@example.com');
   ```

3. Add `<APP_ORIGIN>/auth/callback` to the redirect URLs in Supabase Auth.
4. Set the four values above and build again.

Only allowed people with a confirmed address can read or write. Each person gets one private workspace. To remove someone's access, delete their row from `private.allowed_members`. Their data stays.

Signing in to Relay does not give access to Claude, ChatGPT or Gemini accounts.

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
