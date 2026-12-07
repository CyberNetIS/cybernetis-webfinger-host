# CyberNetIS WebFinger for Tailscale

This service publishes the Okta issuer for accounts at one configured email domain. It returns a JSON Resource Descriptor for any well-formed account at that domain. Okta controls sign-in and application assignment.

## Production GitHub Pages endpoint

GitHub Pages publishes the `docs/` directory on `main` at the custom domain `cybernetis.org`. The static discovery document at `docs/.well-known/webfinger` serves the initial Tailscale administrator `security@cybernetis.org`. Pages serves the same document for any query string. The Node service below supports dynamic per-account responses if needed.

## Configure and run the Node service

Set `EMAIL_DOMAIN` to the domain after the @ in the administrator's Tailscale signup email. Set `OKTA_ISSUER` to the exact `issuer` string in your Okta authorization server's public OpenID configuration. Preserve the issuer path and any trailing slash. Both settings are public. The service needs no Okta client secret or API token.

Run the tests with `node --test` (Node.js 22+). For a local example:

```sh
EMAIL_DOMAIN=example.org OKTA_ISSUER=https://example.okta.com/oauth2/default node server.mjs
```

The included Dockerfile runs the same service on port 8080. Set `PORT` to override the listener.

## Publish and verify

Deploy the service behind your domain's existing HTTPS ingress and route exactly `/.well-known/webfinger` to it, preserving the query string. Keep other website paths on their existing origin. A GitHub project URL alone cannot establish ownership of the email domain.

With your deployment values exported, test public discovery:

```sh
curl -fsS "${OKTA_ISSUER%/}/.well-known/openid-configuration" |
  jq -e --arg issuer "$OKTA_ISSUER" '.issuer == $issuer'

curl -fsSG "https://$EMAIL_DOMAIN/.well-known/webfinger" \
  --data-urlencode "resource=acct:$ADMIN_EMAIL" \
  --data-urlencode 'rel=http://openid.net/specs/connect/1.0/issuer' |
  jq -e --arg subject "acct:$ADMIN_EMAIL" --arg issuer "$OKTA_ISSUER" \
    '.subject == $subject and any(.links[]; .rel == "http://openid.net/specs/connect/1.0/issuer" and .href == $issuer)'
```

Configure the Okta OIDC web application with the redirect URI `https://login.tailscale.com/a/oauth_response`, grant the `openid`, `profile` and `email` scopes, and assign the intended users. In Tailscale's OIDC signup, enter the administrator email and select **Get OIDC Issuer**. Enter the Okta client ID and secret in Tailscale's setup UI. [Tailscale custom OIDC guide](https://tailscale.com/docs/integrations/identity/custom-oidc)
