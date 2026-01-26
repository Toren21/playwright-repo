import { test } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { assertStatus, assertHasFields, assertFieldValues } from './Asserts';
import { login } from '../service';
import testData from './tests.json';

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

const Actions: Record<string, {
    before?: (body: any, params: any) => void;
    after?: (resBody: any) => void;
}> = {
    'CREATE_BATCH': {
        before: (body) => {
            if (body.airport_code === "-") body.airport_code = faker.helpers.arrayElement(["JFK", "LAX", "MIA"]);
            body.flight_number = `FL-${faker.number.int({ min: 100, max: 999 })}`;
        },
        after: (res) => { tempStorage.batch_uuid = res.batch_uuid; }
    },
    'CREATE_ITEM': {
        before: (body) => {
            body.batch_uuid = tempStorage.batch_uuid;
            body.tracking_number = `1Z${faker.string.alphanumeric(16).toUpperCase()}`;
            body.attachments = [generateRandomAttachment()];
        },
        after: (res) => { tempStorage.item_uuids.push(res.item_uuid); }
    },
    'PACK_BATCH': {
        before: (body, params) => {
            const target = body || params;
            body.batch_uuid = tempStorage.batch_uuid;
        }
    },
    'DELETE_BATCH': {
        before: (body, params) => {
            body.batch_uuid = tempStorage.batch_uuid;
        }
    },
    'CHECK_STATUS': {
        before: (body, params) => {
            params.batch_uuid = tempStorage.batch_uuid;
        }
    },
    'CREATE_BATCH_EMPTY': {
        before: (body, params) => {

        }
    },
    'CREATE_ITEM_NOBATCH': {
        before: (body, params) => {
            body.tracking_number = `1Z${faker.string.alphanumeric(16).toUpperCase()}`;
            body.attachments = [generateRandomAttachment()];
        }
    },
    'GET_CREATED_ITEM': {
        before: (body, params) => {
            console.log(tempStorage);
            params.item_uuid = tempStorage.item_uuids[0];
            tempStorage.item_uuids.shift();
        }
    }



};

const getRequestData = (node: any) => {
    const body = node.body ? JSON.parse(JSON.stringify(node.body)) : undefined;
    const params = node.params ? JSON.parse(JSON.stringify(node.params)) : undefined;

    switch (node.action) {
        case 'CREATE_BATCH':
            if (body.airport_code === "-") body.airport_code = faker.helpers.arrayElement(["JFK", "LAX", "MIA"]);
            body.flight_number = `FL-${faker.number.int({ min: 100, max: 999 })}`;
            break;
        case 'CREATE_ITEM':
            body.batch_uuid = tempStorage.batch_uuid;
            body.tracking_number = `1Z${faker.string.alphanumeric(16).toUpperCase()}`;
            body.attachments = [generateRandomAttachment()];
            break;
        case 'PACK_BATCH':
        case 'CHECK_STATUS':
        case 'DELETE_BATCH':
            if (body && 'batch_uuid' in body) body.batch_uuid = tempStorage.batch_uuid;
            if (params && 'batch_uuid' in params) params.batch_uuid = tempStorage.batch_uuid;
            break;
    }
    return { body, params };
};

const generateTests = (nodes: any[]) => {
    for (const node of nodes) {
        if (node.type === 'suite') {
            const describeFn = node.isSerial ? test.describe.serial : test.describe;
            describeFn(node.name, () => generateTests(node.children || []));
            continue;
        }

        test(node.name + ` | Status: ${node.expectedStatus}`, async ({ request }) => {
            for (let i = 0; i < (node.iterations || 1); i++) {
                const body = node.body ? JSON.parse(JSON.stringify(node.body)) : undefined;
                const params = node.params ? JSON.parse(JSON.stringify(node.params)) : undefined;

                const action = Actions[node.action];
                if (action?.before) action.before(body, params);

                const response = await (request as any)[(node.method || 'POST').toLowerCase()](
                    `http://broker.staging.kep.kg${node.endpoint}`,
                    { data: body, params, headers: { 'Authorization': `Bearer ${process.env.AUTH_TOKEN}` } }
                );

                await assertStatus(response, node.expectedStatus);


                if (response.ok() && action?.after) {
                    const resBody = await response.json().catch(() => ({}));
                    action.after(resBody);
                }

                if (node.haveFields) await assertHasFields(response, node.haveFields);
                if (node.expectedValues) await assertFieldValues(response, node.expectedValues);
            }
        });
    }
};

test.describe('API Root Suite', () => {
    test.beforeAll(async ({ request }) => {
        const token = await login(request, testData.authData, testData.authData.endpoint);
        process.env.AUTH_TOKEN = token;
    });

    generateTests(testData.testTree);
});