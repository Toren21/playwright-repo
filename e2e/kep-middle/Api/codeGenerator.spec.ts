import { expect, test } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { assertStatus, assertHasFields, assertFieldValues } from './Asserts';
import { login } from '../service';
import testData from './tests2.json';
import exp from 'constants';

const tempStorage = {
    batch_uuid: "",
    item_uuids: [] as string[],
    barcodes: [] as string[],
    dispatch_codes: [] as string[],
    bag_codes: [] as string[],
    correspondence_codes: [] as string[],
    current_dispatch_bag_count: 0,
    dispatch_code_for_packing: [] as string[]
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

        attachments_type: getVal(input.attachments_type, 1),


        attachments: processedAttachments,

        correspondence_phones: (isEmpty(input.correspondence_phones) || isEmpty(input.correspondence_phones[0]))
            ? [{ phone: faker.phone.number() }]
            : input.correspondence_phones,

        correspondence_email: {
            email: getVal(input.correspondence_email?.email, faker.internet.email())
        },

        aliases: isEmpty(input.aliases) ? ['test-' + [faker.string.alphanumeric(8).toUpperCase()]] : input.aliases,



    };
};

const Actions: Record<string, {
    before?: (body: any, params: any) => void;
    after?: (resBody: any, params: any) => void;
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
        },
        after: (res) => {

            tempStorage.bag_codes.push(res.bag_code);
        }
    },
    'GENERATE_PDF': {
        before: (body, params) => {
            params.correspondence_code = tempStorage.correspondence_codes.shift();
        }
    },
    'CREATE_BAG_SERIAL': {
        before: (body, params) => {
            body.dispatch_code = tempStorage.dispatch_codes[0];
            body.correspondence.push(...tempStorage.correspondence_codes);

            tempStorage.correspondence_codes = [];
        },
        after: (res) => {

            tempStorage.bag_codes.push(res.bag_code);
        }
    },
    'PACK_BAG': {
        before: (body, params) => {
            params.bag_code = tempStorage.bag_codes.shift();
        }

    },
    'PACK_DISPATCH': {
        before: (body, params) => {
            console.log(tempStorage.dispatch_codes);
            params.dispatch_code = tempStorage.dispatch_codes.shift();
        }
    },
    'LOAD_DISPATCH': {
        before: (body, params) => {

        },
        after: (res) => {
            tempStorage.dispatch_codes.push(res.dispatch_code);
            tempStorage.dispatch_code_for_packing.push(res.dispatch_code);
        }
    },
    'LOAD_CORRESPONDENCE': {

        before: (body, params) => {
            Object.assign(body, fillCorrespondence(body));
        },
        after: (res) => {
            tempStorage.barcodes.push(res.barcode);
            tempStorage.correspondence_codes.push(res.correspondence_code);
        }
    },
    'LOAD_BAG': {
        before: (body, params) => {

            if (tempStorage.dispatch_codes.length === 0) {
                throw new Error("No dispatch_codes available in tempStorage!");
            }
            body.dispatch_code = tempStorage.dispatch_codes[0];


            const corrPerBag = params.corr_count ? parseInt(params.corr_count) : 1;
            const pieces = tempStorage.correspondence_codes.splice(0, corrPerBag);

            if (pieces.length === 0) {
                console.warn("Warning: No correspondence_codes left to put in bag!");
            }

            body.correspondence.push(...pieces);



            tempStorage.current_dispatch_bag_count++;

            const bagsPerDispatch = params.bags_per_dispatch ? parseInt(params.bags_per_dispatch) : 1;

            if (tempStorage.current_dispatch_bag_count >= bagsPerDispatch)
                body.is_final = 1;
        },
        after: (res, params) => {
            tempStorage.bag_codes.push(res.bag_code);

            const bagsPerDispatch = params.bags_per_dispatch ? parseInt(params.bags_per_dispatch) : 1;


            if (tempStorage.current_dispatch_bag_count >= bagsPerDispatch) {
                tempStorage.dispatch_codes.shift();
                tempStorage.current_dispatch_bag_count = 0;
                console.log("Dispatch filled, switching to next one...");
            }
        }
    },
    'PACK_ALL_BAGS': {
        before: (body, params) => {
            params.bag_code = tempStorage.bag_codes.shift();
        }
    },
    'PACK_ALL_DISPATCHES': {
        before: (body, params) => {
           
            params.dispatch_code = tempStorage.dispatch_code_for_packing.shift();
        }
    },
    'GENERATE_PDF_ALL' :{
        before: (body, params) => {
            params.correspondence_code= tempStorage.correspondence_codes.shift();
        }
    }
};

const generateTests = (nodes: any[]) => {
    for (const node of nodes) {
        if (node.type === 'suite') {
            const describeFn = node.isSerial ? test.describe.serial : test.describe;
            describeFn(node.name, () => generateTests(node.children || []));
            continue;
        }

        test(node.name + ` | Status: ${node.expectedStatus}`, async ({ request }) => {

            test.setTimeout(120 * 120 * 1000);

            for (let i = 0; i < (node.iterations || 1); i++) {
                const initialParams = node.params || {};
                const repeatCount = initialParams.count ? parseInt(initialParams.count) : 1;


                const batchSize = ['LOAD_CORRESPONDENCE', 'GENERATE_PDF_ALL'].includes(node.action) ? 8 : 1;

                const startTime = performance.now();
                console.log(`\n🚀 [START] Action: ${node.action} | Total: ${repeatCount} | Batch Size: ${batchSize}`);

                for (let k = 0; k < repeatCount; k += batchSize) {
                    const batchPromises = [];


                    for (let j = 0; j < batchSize && (k + j) < repeatCount; j++) {
                        const currentIteration = k + j;

                        batchPromises.push((async (index) => {

                            const body = node.body ? JSON.parse(JSON.stringify(node.body)) : undefined;
                            const params = node.params ? JSON.parse(JSON.stringify(node.params)) : undefined;
                            if (params && params.count) delete params.count;

                            const action = Actions[node.action];


                            if (action?.before) action.before(body, params);

                            let finalEndpoint = node.endpoint;
                            if (params) {
                                Object.keys(params).forEach(key => {
                                    finalEndpoint = finalEndpoint.replace(`{${key}}`, params[key]);
                                });
                            }

                            // 2. Отправка запроса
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

                            if (response.ok()) {
                                const resBody = await response.json().catch(() => ({}));

                                if (action?.after) action.after(resBody, params);


                                if (index % 500 === 0 || index === repeatCount - 1) {
                                    console.log(`[${index + 1}/${repeatCount}] Completed ${node.action}`);
                                }
                            }
                        })(currentIteration));
                    }


                    await Promise.all(batchPromises);
                }

                const endTime = performance.now();
                console.log(`✅ [FINISH] ${node.action} | Time: ${((endTime - startTime) / 1000).toFixed(2)}s`);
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