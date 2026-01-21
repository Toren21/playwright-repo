import { test } from '@playwright/test';
import { assertStatus, assertHasFields, assertFieldValues } from './Asserts';
import { login } from '../service';
import data from './data.json';

test.describe('API POST Requests', () => {
    let authToken: string;

    function generateTrackingNumber(): string {
        const chars = '0123456789ABCDEFGHIJKLMNPQRSTUVWXYZ';
        let result = '1Z'; 
        for (let i = 0; i < 16; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }


    test.beforeAll(async ({ request }) => {
        authToken = await login(request, data.authData, data.authData.endpoint);
    });

    for (const testCase of data.postTests) {
        test(testCase.name, async ({ request }) => {
            let payload = { ...testCase.body };
            payload.tracking_number = generateTrackingNumber();

            const response = await test.step(`Send POST to ${testCase.endpoint}`, async () => {
                return await request.post(`http://broker.staging.kep.kg/${testCase.endpoint}`, {
                    data: payload,
                    headers: {
                        'Authorization': `Bearer ${authToken}`,
                        'Content-Type': 'application/json'
                    }
                });
            });

            await test.step('Assertions', async () => {
                await assertStatus(response, testCase.expectedStatus);
                await assertHasFields(response, testCase.haveFields);

                if (testCase.expectedValues) {
                    await assertFieldValues(response, testCase.expectedValues);
                }
            });
        });
    }
});