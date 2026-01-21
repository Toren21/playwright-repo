import { test } from '@playwright/test';
import { assertStatus, assertHasFields } from './Asserts';
import { login } from '../service';
import data from './data.json';

test.describe('Item GET Requests', () => {
  let authToken: string;

  test.beforeAll(async ({ request }) => {
    authToken = await login(request, data.authData, data.authData.endpoint);
  });

  for (const testCase of data.getItemTests) {
    test(testCase.name, async ({ request }) => {

      const headers: Record<string, string> = {};


      if (testCase.expectedStatus !== 401) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      const response = await test.step('Send GET Request', async () => {
        return await request.get(testCase.endpoint, {
          params: testCase.params,
          headers: headers
        });
      });



      await test.step('Assertions', async () => {
        await assertStatus(response, testCase.expectedStatus);
        await assertHasFields(response, testCase.haveFields);
      });
    });
  }
});