# FaceTec Browser SDK — Render-backed Live Verification demo

This project adapts the FaceTec Browser SDK 10.1.18 JavaScript sample to the verification page. It uses the existing Render API for the Person A / Person B code flow and routes FaceTec session requests through Render.

## IMPORTANT: Deploy the backend change first

The updated browser app depends on these endpoints on your Render API:

- `POST /startVerificationAttempt`
- `POST /facetec/process-request`
- `POST /createVerification` (now requires `{ "attemptId": "..." }` and refuses to issue a code until FaceTec's server response says `result.livenessProven: true`)
- `POST /checkCode`

Do not replace the browser project until the updated backend is deployed and the Render service is healthy.

### Render configuration

1. In the existing .NET backend source, replace `VerificationApi/VerificationApi/Program.cs` with the `Program.cs` supplied in the backend patch ZIP.
2. Open the Render dashboard for the existing `verificationapi-smti` service.
3. Open **Environment** and add `FACETEC_DEVICE_KEY`.
4. Set its value to the `DeviceKeyIdentifier` value in the browser project's root `Config.js` (copy the characters inside the quotes). This is the FaceTec Device Key Identifier, not a password.
5. Save the environment change and deploy the updated backend source.
6. After deployment, open `https://verificationapi-smti.onrender.com/` and confirm it responds with `API is running` in JSON.

The backend defaults to FaceTec's Testing API endpoint for development. `FACETEC_API_ENDPOINT` can override that endpoint if required. Do not add production secrets to browser JavaScript.

## Run locally on Windows

1. Extract this ZIP into a new folder, for example `C:\FaceTecSDK-browser-10.1.18`.
2. Open the extracted folder in File Explorer.
3. Click the address bar, type `powershell`, and press Enter.
4. Run `npm install` and wait for it to finish.
5. Run `npm run facetec-browser-sdk` and keep the PowerShell window open.
6. Open `http://localhost:8000/sample-apps/sample-app-js/` in your browser.
7. Allow camera access when prompted, then press **Verify**.

## Expected behaviour

- Person A presses **Verify**. The browser first asks Render to create a server-tracked attempt.
- The FaceTec SDK sends session request blobs to Render, which forwards them to FaceTec's Testing API.
- Render inspects FaceTec's server response and records `result.livenessProven` for that specific attempt when present.
- If FaceTec completes and the server has confirmed liveness, `/createVerification` issues a six-digit code that expires after five minutes.
- If the check fails, is cancelled, or Render has no confirmed positive liveness result, no code is issued.
- Person B enters the code through `/checkCode`; codes can be used once.

## Limitations

- This is a development integration using FaceTec's Testing API. Before production, use the customer-approved FaceTec server integration and configure the appropriate server endpoint and credentials.
- Verification attempts and codes are held in memory on the Render process. A restart clears outstanding attempts and codes. A persistent, shared datastore should be added before production or multi-instance use.
- Rate limiting, abuse monitoring, and stricter origin policy should be added before production.
- The older Flutter demo directly called `/createVerification` without FaceTec. After the backend update, that old button will correctly be rejected until the Flutter client itself is integrated with FaceTec.
