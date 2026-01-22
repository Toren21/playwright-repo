import { test } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { assertStatus, assertHasFields } from './Asserts';
import { login, getRandomElement } from '../service';
import data from './data.json';

const tempStorage = {
    batch_uuid: "",
    item_uuids: [] as string[]
};


const generateRandomAttachment = () => ({
    description: faker.commerce.productName(),
    declared_value: parseFloat(faker.commerce.price({ min: 10, max: 500 })),
    quantity: faker.number.int({ min: 1, max: 5 }),
    weight: faker.number.int({ min: 100, max: 2000 }),
    hs_code: faker.helpers.arrayElement(["84713000", "85171300", "95030010"]),
    country_of_origin: "US"
});

test.describe('API POST Requests with Random Items', () => {
    let authToken: string;

    test.beforeAll(async ({ request }) => {
        authToken = await login(request, data.authData, data.authData.endpoint);
    });

    for (const testCase of data.postTests) {
        test(testCase.name, async ({ request }) => {
            const isItemCreation = testCase.endpoint.includes('/item/create');
            const iterations = isItemCreation ? faker.number.int({ min: 1, max: 7 }) : 1;

            for (let i = 0; i < iterations; i++) {

                const payload = JSON.parse(JSON.stringify(testCase.body));

                if (isItemCreation) {
                    payload.batch_uuid = tempStorage.batch_uuid;
                    payload.tracking_number = `1Z${faker.string.alphanumeric(16).toUpperCase()}`;
                    payload.bag_label = `LB${faker.number.int({ min: 100000, max: 999999 })}`;
                    payload.is_gift = getRandomElement([true, false]);

                    payload.attachments = [generateRandomAttachment()];


                } else if (testCase.endpoint.includes('/batch/create')) {

                    if (payload.airport_code === "-") {
                        payload.airport_code = faker.helpers.arrayElement(["DFW", "JFK", "LAX", "MIA", "ORD"]);
                    }
                    payload.flight_number = `FL-${faker.number.int({ min: 100, max: 999 })}`;
                }

                const response = await request.post(`http://broker.staging.kep.kg${testCase.endpoint}`, {
                    data: payload,
                    headers: { 'Authorization': `Bearer ${authToken}` }
                });

                await assertStatus(response, testCase.expectedStatus);
                const body = await response.json();

                if (body.batch_uuid && !isItemCreation) {
                    tempStorage.batch_uuid = body.batch_uuid;
                }
            }
            console.log(`Successfully processed ${testCase.name} with ${iterations} items.`);
        });
    }
});