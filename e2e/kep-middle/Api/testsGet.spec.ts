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

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };


      // Если в JSON не указано, по умолчанию считаем true (через ! == false)
      if (testCase.isAuthRequired !== false) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      const response = await test.step(`Send GET Request ${testCase.endpoint}`, async () => {
        return await request.get(`http://broker.staging.kep.kg/${testCase.endpoint}`, {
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