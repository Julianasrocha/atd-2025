# ATD-2025 — E-commerce API (Start & Tests)

This README is focused on how to start the API and run the K6 performance tests. It also shows short code snippets indicating where each required performance-test concept is implemented in the code.

**Start the API**
- **Install dependencies:** `npm install`
- **Start in development:** `npm run dev`
- **Start in production:** `npm start`
- **Base URL:** `http://localhost:3000`

**Run Performance Tests (k6)**
- **Quick run (development):**
  - `npm run test:performance:dev` — convenience script that runs the K6 test with 10 VUs for 15s and exports a dashboard snapshot.
- **Run with web dashboard export (produces HTML):**
  - `npx cross-env K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PERIOD=2s K6_WEB_DASHBOARD_EXPORT=test/k6/report.html npm run k6:run`
- **Direct k6 debug (single-VU):**
  - `npx cross-env DEBUG=1 k6 run --vus 1 --duration 15s test/k6/checkout.test.js`

- **Generated HTML report location (when using dashboard export):** `test/k6/report.html`

**If you have k6 installed globally you can also run:**
```
k6 run --out web-dashboard test/k6/checkout.test.js
```
and open the dashboard UI (default `http://localhost:6565`) or export a snapshot with the env vars shown above.

**Where the required concepts are applied (short snippets and explanation)**

- **Thresholds:** `test/k6/checkout.test.js` — options include thresholds for request timings.
  - Snippet:
    - `export const options = { stages: [{ duration: '5s', target: 5 }, { duration: '10s', target: 10 }, { duration: '5s', target: 0 }], thresholds: { http_req_duration: ['p(95)<2000'] } };`

- **Checks:** used after HTTP calls to assert status and response content.
  - File: `test/k6/checkout.test.js`
  - Snippet:
    - `check(response, { 'Login: Status is 200': (r) => r.status === 200, 'Login: Token is present': (r) => { try { return r.json().data && r.json().data.token; } catch (e) { return false; } } });`

- **Helpers:** small functions live in `test/k6/helpers/` (e.g. `generateRandomEmail.js`, `getBaseUrl.js`) and are imported by the main script to keep requests reusable.
  - Example import in `test/k6/checkout.test.js`:
    - `import { generateRandomEmail } from './helpers/generateRandomEmail.js';`

- **Trends:** custom metrics to record durations for register/login/checkout.
  - File: `test/k6/checkout.test.js`
  - Snippet:
    - `import { Trend } from 'k6/metrics'; const registerTrend = new Trend('register_duration'); registerTrend.add(response.timings.duration);`

- **Faker:** `k6/x/faker` is used to generate unique user names.
  - File: `test/k6/checkout.test.js`
  - Snippet:
    - `import * as faker from 'k6/x/faker'; const fakeGen = new faker.Faker(); const name = fakeGen.person.firstName();`

- **Environment Variable:** the script reads `__ENV.BASE_URL` to allow testing against other targets.
  - Snippet:
    - `const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';` (used in `test/k6/checkout.test.js`)

- **Stages:** implemented in `options.stages` to ramp VUs.
  - See the `options` snippet under Thresholds.

- **Reuse of Response:** the login response token is extracted and reused for the checkout request's `Authorization` header.
  - Snippet:
    - `token = response.json().data.token;` then later `headers: { Authorization: `Bearer ${token}` }`

- **Token Authentication:** checkout endpoint requires `Authorization: Bearer <token>` (implemented in `src/middleware/auth.js` and enforced by routes).

- **Data-Driven Testing:** test uses `__VU` / `__ITER` and Faker to produce unique users and payloads per virtual user/iteration.
  - Snippet:
    - `const email = generateRandomEmail();` where the helper uses `__VU`/`Date.now()` to guarantee uniqueness.

- **Groups:** the script uses `group('User Registration', ...)`, `group('User Login', ...)`, `group('Create Product', ...)` and `group('Checkout Create', ...)` to structure the flow and make results readable in the dashboard.
  - Example: `group('User Registration', () => { ... });`

If you need more detailed mappings (line numbers or extended snippets), tell me which concept you'd like expanded and I will add the exact code excerpt and file path.

---

**Quick Troubleshooting**
- If `checkout` fails with `Insufficient stock` during repeated runs, restart the server (`node src/app.js`) to reset in-memory products, or run the test script which now creates a dedicated product per run.

**Contact / Next steps**
- If you want, I can:
  - add a small script to reset products for local testing, or
  - add an npm script to generate the HTML report automatically after a run.

---

Generated HTML report path: `test/k6/report.html`
