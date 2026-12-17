# Genu.me mobile verification demo

The Genu.me page is a static mobile-friendly front end. It uploads the selected photo to the Genu.me `VerificationApi`, which creates a Didit Sandbox session with that photo as the face-match reference. The user's phone then opens Didit's hosted liveness and face-match flow. After Didit redirects back, the API retrieves the decision and issues a short-lived Genu code only for an approved session.

## Run locally

1. Install Node.js.
2. Run `npm install`.
3. Run `npm start` and open the printed local URL.

The Didit callback must use an HTTPS page available to the phone, so for mobile testing use the deployed Genu.me page and deployed `VerificationApi` rather than `localhost`.

## Render API configuration for Didit Sandbox

Add these environment variables to the `VerificationApi` service in Render:

- `DIDIT_API_KEY`: the Sandbox API key. Keep it on the server; never put it in this web project.
- `DIDIT_WORKFLOW_ID`: the published Sandbox workflow ID with Liveness and Face Match enabled.
- `DIDIT_CALLBACK_URL`: the HTTPS URL of `face-check.html` on the deployed Genu.me site (for example, `https://genu.me/face-check.html`).
- `GENU_ALLOWED_ORIGIN`: the origin of the deployed Genu.me site, without a path (for example, `https://genu.me`).

Add the Genu.me site origin to the Sandbox application's allowed domains in Didit. Sandbox sessions are free and their outcomes are simulated; the mobile redirect and service integration can be demonstrated, but this does not verify real liveness decisions. The API's demo session and code state is held in memory and is cleared when its Render service restarts.

## Shareable verification links

After approval, the result page offers a shareable link using the current site origin and the six-digit code (for example, `https://genu.me/123456`). The recipient page checks the code through `VerificationApi`; the first check consumes it, and it expires after five minutes.

For short links on a Render Static Site, add a rewrite in **Settings → Redirects/Rewrites**:

- Action: **Rewrite**
- Source: `/*`
- Destination: `/face-check.html`

Render serves existing files normally and rewrites unknown paths such as `/123456` to the page while keeping the short URL in the address bar. Attach the custom domain to this static site, set `GENU_ALLOWED_ORIGIN` to its origin, set `DIDIT_CALLBACK_URL` to its `/face-check.html` URL, and add the domain to Didit's allowed domains.
