import { test } from '@playwright/test';
import { assertStatus, assertHasFields} from './Asserts';
import { login } from '../service';
import data from './data.json';

test.describe('API POST Requests', () => {
  let authToken: string;

  test.beforeAll(async ({ request }) => {
    authToken = await login(request, data.authData, data.authData.endpoint);
  });

  for (const testCase of data.postTests) {
    test(testCase.name, async ({ request }) => {
      
      const response = await test.step(`Send POST to ${testCase.endpoint}`, async () => {
        return await request.post(testCase.endpoint, {
          data: testCase.body, 
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
          }
        });
      });

      await test.step('Assertions', async () => {
        await assertStatus(response, testCase.expectedStatus);
        await assertHasFields(response, testCase.haveFields);
      });
    });
  }
});