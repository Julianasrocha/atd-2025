import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Trend } from 'k6/metrics';
import * as faker from 'k6/x/faker';
import { generateRandomEmail } from './helpers/generateRandomEmail.js';
import { getBaseUrl } from './helpers/getBaseUrl.js';

export const options = {
  stages: [
    { duration: '5s', target: 5 },
    { duration: '10s', target: 10 },
    { duration: '5s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],
  },
};

const registerTrend = new Trend('register_duration');
const loginTrend = new Trend('login_duration');

const checkoutCreateDuration = new Trend('checkout_create_duration');

export default function () {
  const baseUrl = getBaseUrl();
  const email = generateRandomEmail();
  const password = 'Password123!';
  const fakeGen = new faker.Faker();
  const name = fakeGen.person.firstName();

  group('User Registration', () => {
    const payload = JSON.stringify({ name: name, email: email, password: password });
    const params = { headers: { 'Content-Type': 'application/json' } };
    const response = http.post(`${baseUrl}/auth/register`, payload, params);
    registerTrend.add(response.timings.duration);
    check(response, { 'Register: Status is 201 or 200': (r) => r.status === 201 || r.status === 200 });
  });

  sleep(1);

  let token;
  group('User Login', () => {
    const payload = JSON.stringify({ email: email, password: password });
    const params = { headers: { 'Content-Type': 'application/json' } };
    const response = http.post(`${baseUrl}/auth/login`, payload, params);
    loginTrend.add(response.timings.duration);
    check(response, {
      'Login: Status is 200': (r) => r.status === 200,
      'Login: Token is present': (r) => {
        try { return r.json().data && r.json().data.token; } catch (e) { return false; }
      },
    });
    try { token = response.json().data.token; } catch (e) { token = undefined; }
  });

  sleep(1);

    let productIdForTest = 1; 
    group('Create Product', () => {
      try {
        const productPayload = JSON.stringify({
          name: `Perf Product ${__VU}-${Date.now()}`,
          description: 'Created by k6 test',
          price: 9.99,
          stock: 1000
        });
        const paramsWithAuth = { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` } };
        const createResp = http.post(`${baseUrl}/products`, productPayload, paramsWithAuth);
        check(createResp, { 'Create Product: Status is 201 or 200': (r) => r.status === 201 || r.status === 200 });
        try { productIdForTest = createResp.json().data && createResp.json().data.id ? createResp.json().data.id : productIdForTest; } catch (e) { /* keep fallback */ }
      } catch (err) {
        // If product creation fails, keep using productId 1 (existing product)
      }
    });

    const checkoutPayload = {
      items: [{ productId: productIdForTest, quantity: 1 }],
      paymentMethod: 'cash',
    };

  group('Checkout Create', () => {
    const payload = JSON.stringify(checkoutPayload);
    const params = { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` } };
    const response = http.post(`${baseUrl}/checkout`, payload, params);
    checkoutCreateDuration.add(response.timings.duration);
    check(response, { 'Checkout: Status is 200': (r) => r.status === 200 });
  });

  sleep(1);
}

