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
- `DIDIT_CALLBACK_URL`: the HTTPS URL of `flow-prototype.html` on the deployed Genu.me site.
- `GENU_ALLOWED_ORIGIN`: the origin of the deployed Genu.me site, without a path (for example, `https://your-genu-site.onrender.com`).

Add the Genu.me site origin to the Sandbox application's allowed domains in Didit. Sandbox sessions are free and their outcomes are simulated; the mobile redirect and service integration can be demonstrated, but this does not verify real liveness decisions. The API's demo session and code state is held in memory and is cleared when its Render service restarts.
