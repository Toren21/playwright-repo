import { test } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { assertStatus, assertHasFields, assertFieldValues } from './Asserts';
import { login } from '../service';
import testData from './tests2.json';

const tempStorage = {
    batch_uuid: "",
    item_uuids: [] as string[],
    barcodes: [] as string[],
    dispatch_codes: [] as string[],
    bag_codes: [] as string[],
    correspondence_codes: [] as string[]
};

const generateRandomAttachment = () => ({
    description: faker.commerce.productName(),
    declared_value: parseFloat(faker.commerce.price({ min: 10, max: 500 })),
    quantity: faker.number.int({ min: 1, max: 5 }),
    weight: faker.number.int({ min: 100, max: 2000 }),
    hs_code: faker.helpers.arrayElement(["84713000", "85171300", "95030010"]),
    country_of_origin: "US"
});

export const fillCorrespondence = (input: any = {}) => {

    const isEmpty = (val: any) =>
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '') ||
        (Array.isArray(val) && val.length === 0) ||
        (typeof val === 'object' && Object.keys(val).length === 0);

    const getVal = (val: any, fallback: any) => (isEmpty(val) ? fallback : val);


    const processedAttachments = (input.attachments || [{}]).map((att: any) => ({
        description: getVal(att.description, faker.commerce.productName()),
        quantity: getVal(att.quantity, faker.number.int({ min: 1, max: 5 })),
        weight: getVal(att.weight, faker.number.int({ min: 100, max: 2000 })),
        price: getVal(att.price, parseFloat(faker.commerce.price({ min: 10, max: 500 }))),
        tn_ved_group_code: getVal(att.tn_ved_group_code, faker.string.numeric(6)),
        country_of_origin: getVal(att.country_of_origin, "US")
    }));

    return {

        sender_country_code: getVal(input.sender_country_code, "US"),
        destination_country_code: getVal(input.destination_country_code, "US"),
        registration_type_code: getVal(input.registration_type_code, "KEPBKREGT25527049405857792"),


        sender_fname: getVal(input.sender_fname, faker.person.firstName()),
        sender_lname: getVal(input.sender_lname, faker.person.lastName()),
        sender_city: getVal(input.sender_city, faker.location.city()),
        sender_zip: getVal(input.sender_zip, faker.location.zipCode()),
        sender_address: getVal(input.sender_address, faker.location.streetAddress()),
        sender_province: getVal(input.sender_province, faker.location.state()),


        destination_fname: getVal(input.destination_fname, faker.person.firstName()),
        destination_lname: getVal(input.destination_lname, faker.person.lastName()),
        destination_city: getVal(input.destination_city, faker.location.city()),
        destination_zip: getVal(input.destination_zip, faker.location.zipCode()),
        destination_address: getVal(input.destination_address, faker.location.streetAddress()),
        destination_province: getVal(input.destination_province, faker.location.state()),

        weight: getVal(input.weight, 0),
        length: getVal(input.length, 1),
        width: getVal(input.width, 1),
        height: getVal(input.height, 1),


        attachments_currency_code: getVal(input.attachments_currency_code, "USD"),
        ioss: getVal(input.ioss, "IM" + faker.string.numeric(10)),
        mail_format: getVal(input.mail_format, "P"),
        attachments_type: getVal(input.attachments_type, 1),


        attachments: processedAttachments,

        correspondence_phones: (isEmpty(input.correspondence_phones) || isEmpty(input.correspondence_phones[0]))
            ? [{ phone: faker.phone.number() }]
            : input.correspondence_phones,

        correspondence_email: {
            email: getVal(input.correspondence_email?.email, faker.internet.email())
        },

        aliases: isEmpty(input.aliases) ? ['test-' + [faker.string.alphanumeric(8).toUpperCase()]] : input.aliases,


        // services: getVal(input.services, {
        //   "KEPBKSVC25994159311552516": "KEPBKSVCI25994159311552532"
        // })
    };
};

const Actions: Record<string, {
    before?: (body: any, params: any) => void;
    after?: (resBody: any) => void;
}> = {
    // ------- API BROKER -----------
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
    },
    // ------- API SG -----------
    'CREATE_CORR': {
        before: (body, params) => {

            Object.assign(body, fillCorrespondence(body));

        },
        after: (res) => {
            tempStorage.barcodes.push(res.barcode);
            tempStorage.correspondence_codes.push(res.correspondence_code);
            console.log('From CREATE_CORR:');
            console.log(tempStorage);
        }
    },
    'CREATE_DISPATCH': {
        before: (body, params) => {

        },
        after: (res) => {
            tempStorage.dispatch_codes.push(res.dispatch_code);
        }
    },
    'CREATE_BAG': {
        before: (body, params) => {
            body.dispatch_code = tempStorage.dispatch_codes.shift();
            body.correspondence.push(...tempStorage.correspondence_codes);

            tempStorage.correspondence_codes = [];
        }
    },
    'GENERATE_PDF': {
        before: (body, params) => {
            params.correspondence_code = tempStorage.correspondence_codes.shift();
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

                // --- Smart things to do ---
                let finalEndpoint = node.endpoint;
                if (params) {

                    Object.keys(params).forEach(key => {
                        const placeholder = `{${key}}`;
                        if (finalEndpoint.includes(placeholder)) {
                            finalEndpoint = finalEndpoint.replace(placeholder, params[key]);

                        }
                    });
                }


                console.log(`\n--- Executing ${node.method || 'POST'} ${finalEndpoint} ---`);

                const response = await (request as any)[(node.method || 'POST').toLowerCase()](
                    `${testData.authData.baseUrl}${finalEndpoint}`,
                    {
                        data: body,
                        params,
                        headers: {
                            'Authorization': `Bearer ${process.env.AUTH_TOKEN}`,
                            'Accept': 'application/json'
                        }
                    }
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