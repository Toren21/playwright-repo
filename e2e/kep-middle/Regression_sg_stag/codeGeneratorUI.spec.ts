import { expect, test, Page, Locator } from '@playwright/test';
import { faker } from '@faker-js/faker';
import * as allure from "allure-js-commons";
// Добавлены недостающие импорты ассертов
import { assertStatus, assertHasFields, assertFieldValues } from '../Api/Asserts';
import { bagsPack, createBag, createDispatch, dispatchesPack, login } from '../service';
import { loginWithPage } from '../service';
import testData from './tests.json';

// --- ХРАНИЛИЩА ДАННЫХ ---
const apiStorage = {
    batch_uuid: "",
    item_uuids: [] as string[],
    barcodes: [] as string[],
    dispatch_codes: [] as string[],
    bag_codes: [] as string[],
    correspondence_codes: [] as string[],
    current_dispatch_bag_count: 0,
    dispatch_code_for_packing: [] as string[]
};

const uiStorage = {
    letterBarecode: '',
    letterCode: '',
    dispatchCodes: {
        dispatchCode: '',
        dispatchS8: ''
    },
    bagCode: ''
};

// --- HELPERS ---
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
        val === undefined || val === null ||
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
            ? [{ phone: faker.phone.number() }] : input.correspondence_phones,
        correspondence_email: { email: getVal(input.correspondence_email?.email, faker.internet.email()) },
        aliases: isEmpty(input.aliases) ? ['test-' + faker.string.alphanumeric(8).toUpperCase()] : input.aliases,
    };
};

// --- API ACTIONS MAP (Объединенная логика) ---
const apiActions: Record<string, {
    before?: (body: any, params: any) => void;
    after?: (resBody: any, params: any) => void;
}> = {
    'CREATE_BATCH': {
        before: (body) => {
            if (body.airport_code === "-") body.airport_code = faker.helpers.arrayElement(["JFK", "LAX", "MIA"]);
            body.flight_number = `FL-${faker.number.int({ min: 100, max: 999 })}`;
        },
        after: (res) => { apiStorage.batch_uuid = res.batch_uuid; }
    },
    'CREATE_ITEM': {
        before: (body) => {
            body.batch_uuid = apiStorage.batch_uuid;
            body.tracking_number = `1Z${faker.string.alphanumeric(16).toUpperCase()}`;
            body.attachments = [generateRandomAttachment()];
        },
        after: (res) => { apiStorage.item_uuids.push(res.item_uuid); }
    },
    'PACK_BATCH': { before: (body) => { body.batch_uuid = apiStorage.batch_uuid; } },
    'DELETE_BATCH': { before: (body) => { body.batch_uuid = apiStorage.batch_uuid; } },
    'CHECK_STATUS': { before: (body, params) => { params.batch_uuid = apiStorage.batch_uuid; } },
    'CREATE_ITEM_NOBATCH': {
        before: (body) => {
            body.tracking_number = `1Z${faker.string.alphanumeric(16).toUpperCase()}`;
            body.attachments = [generateRandomAttachment()];
        }
    },
    'GET_CREATED_ITEM': {
        before: (body, params) => {
            params.item_uuid = apiStorage.item_uuids.shift();
        }
    },
    'CREATE_CORR': {
        before: (body) => { Object.assign(body, fillCorrespondence(body)); },
        after: (res) => {
            apiStorage.barcodes.push(res.barcode);
            apiStorage.correspondence_codes.push(res.correspondence_code);
        }
    },
    'CREATE_DISPATCH': {
        after: (res) => { apiStorage.dispatch_codes.push(res.dispatch_code); }
    },
    'CREATE_BAG': {
        before: (body) => {
            body.dispatch_code = apiStorage.dispatch_codes.shift();
            body.correspondence.push(...apiStorage.correspondence_codes);
            apiStorage.correspondence_codes = [];
        },
        after: (res) => { apiStorage.bag_codes.push(res.bag_code); }
    },
    'GENERATE_PDF': { before: (body, params) => { params.correspondence_code = apiStorage.correspondence_codes.shift(); } },
    'CREATE_BAG_SERIAL': {
        before: (body) => {
            body.dispatch_code = apiStorage.dispatch_codes[0];
            body.correspondence.push(...apiStorage.correspondence_codes);
            apiStorage.correspondence_codes = [];
        },
        after: (res) => { apiStorage.bag_codes.push(res.bag_code); }
    },
    'PACK_BAG': { before: (body, params) => { params.bag_code = apiStorage.bag_codes.shift(); } },
    'PACK_DISPATCH': { before: (body, params) => { params.dispatch_code = apiStorage.dispatch_codes.shift(); } },
    'LOAD_DISPATCH': {
        after: (res) => {
            apiStorage.dispatch_codes.push(res.dispatch_code);
            apiStorage.dispatch_code_for_packing.push(res.dispatch_code);
        }
    },
    'LOAD_CORRESPONDENCE': {
        before: (body) => { Object.assign(body, fillCorrespondence(body)); },
        after: (res) => {
            apiStorage.barcodes.push(res.barcode);
            apiStorage.correspondence_codes.push(res.correspondence_code);
        }
    },
    'LOAD_BAG': {
        before: (body, params) => {
            if (apiStorage.dispatch_codes.length === 0) throw new Error("No dispatch_codes in apiStorage!");
            body.dispatch_code = apiStorage.dispatch_codes[0];
            const corrPerBag = params.corr_count ? parseInt(params.corr_count) : 1;
            body.correspondence.push(...apiStorage.correspondence_codes.splice(0, corrPerBag));
            apiStorage.current_dispatch_bag_count++;
            const bagsPerDispatch = params.bags_per_dispatch ? parseInt(params.bags_per_dispatch) : 1;
            if (apiStorage.current_dispatch_bag_count >= bagsPerDispatch) body.is_final = 1;
        },
        after: (res, params) => {
            apiStorage.bag_codes.push(res.bag_code);
            const bagsPerDispatch = params.bags_per_dispatch ? parseInt(params.bags_per_dispatch) : 1;
            if (apiStorage.current_dispatch_bag_count >= bagsPerDispatch) {
                apiStorage.dispatch_codes.shift();
                apiStorage.current_dispatch_bag_count = 0;
            }
        }
    },
    'PACK_ALL_BAGS': { before: (body, params) => { params.bag_code = apiStorage.bag_codes.shift(); } },
    'PACK_ALL_DISPATCHES': { before: (body, params) => { params.dispatch_code = apiStorage.dispatch_code_for_packing.shift(); } },
    'GENERATE_PDF_ALL': { before: (body, params) => { params.correspondence_code = apiStorage.correspondence_codes.shift(); } },
    'TEST_API': {
        before: (body) => {
            console.log('Executing TEST_API action before');
        },
        after: (res) => {
            console.log("TEST_API response received with test_field:", res);
        }
    }
};

async function executeUiStep(page: Page, step: any, baseUrl: string = '') {

    let locator: Locator | null = null;

    if (step.selector) {

        if (step.selector.includes('|')) {
            const [selector, index] = step.selector.split('|');

            locator = page.locator(selector).nth(parseInt(index, 10));
        } else {

            locator = page.locator(step.selector);
        }
    };

    await allure.step(`UI Action: ${step.action} | Selector: ${step.selector || 'N/A'}`, async () => {
        switch (step.action) {
            case 'click':
                await locator?.click();
                break;
            case 'fill':
                await locator?.fill(step.value || '');
                break;
            case 'check':
                await locator?.check();
                break;
            case 'goto':
                const url = step.value.startsWith('http') ? step.value : (baseUrl + step.value);
                await page.goto(url);
                break;
            case 'hover':
                await locator?.hover();
                break;
            case 'press':

                locator ? await locator.press(step.value) : await page.keyboard.press(step.value);
                break;
            case 'evaluate':
                // TO DO

                break;
            case 'waitFor':
                {
                    if (locator) {
                        await locator.waitFor({ state: 'visible' });
                    } else {
                        await page.waitForTimeout(parseInt(step.value) || 1000);
                    }
                    break;
                }
            case 'see':
            case 'visible': {
                await locator?.waitFor({ state: 'visible' });
                break;
            }
            case 'openDropdown': {
                await expect(page.locator(step.selector)).toBeVisible();
                await page.locator(step.selector).evaluate((node: any) => node.classList.add('open'));
                break;
            }
            case 'barecodeAssign': {
                let letterBarecode = await page.locator('tr:nth-last-child(2) > td:first-child').innerText();
                let letterCode = (
                    await page
                        .locator('#correspondenceOutgoingTbody > tr:nth-last-child(2) > td:nth-child(6) [data-correspondence-code]')
                        .getAttribute('data-correspondence-code')
                )!;
                console.log(letterCode);
                letterCode = letterCode.trim().replace(/\n/g, '');
                letterBarecode = letterBarecode.trim().replace(/\n/g, '');
                uiStorage.letterBarecode = letterBarecode;
                uiStorage.letterCode = letterCode;
                console.log(uiStorage);
                break;


            }
            case 'createDispatchService': {
                let rawValue = step.value;
                let dispatchData;

                try {

                    const cleanedValue = rawValue.trim();


                    dispatchData = JSON.parse(cleanedValue.replace(/,\s*}/, '}'));

                } catch (e) {
                    console.error("❌ Ошибка парсинга JSON в step.value:", e);

                    console.log("Пришло в value:", rawValue);
                    throw new Error("Не удалось прочитать данные для создания депеши. Проверь формат JSON в поле value.");
                }

                uiStorage.dispatchCodes = await createDispatch(page, dispatchData, testData.authData.ui.baseUrl);
                console.log("Dispatch codes saved to uiStorage:", uiStorage.dispatchCodes);
                break;
            }
            case 'createBag': {
                let rawValue = step.value;
                let bagData;

                try {

                    const cleanedValue = rawValue.trim();


                    bagData = JSON.parse(cleanedValue.replace(/,\s*}/, '}'));

                } catch (e) {
                    console.error("❌ Ошибка парсинга JSON в step.value:", e);

                    console.log("Пришло в value:", rawValue);
                    throw new Error("Не удалось прочитать данные для создания депеши. Проверь формат JSON в поле value.");
                }

                uiStorage.bagCode = await createBag(page, bagData, uiStorage, testData.authData.ui.baseUrl);

                break;
            }
            case 'bagsPacking': {
                await bagsPack(page, testData.authData.ui.baseUrl);
            }
            case 'dispatchsPacking': {
                await dispatchesPack(page, testData.authData.ui.baseUrl);
            }

        }


        // --- Блок Ассерций ---
        if (step.assertion) {
            const pageAssertions = ['toHaveURL', 'toHaveTitle'];
            const isPageAssertion = pageAssertions.includes(step.assertion);

            if (isPageAssertion) {
                await (expect(page) as any)[step.assertion](step.value);
            } else {
                if (!locator) throw new Error(`Assertion "${step.assertion}" requires a selector.`);

                const expectLocator = expect(locator);


                if (step.assertion === 'toHaveCSS') {

                    const parts = step.value.split(/[:;]/);
                    const prop = parts[0]?.trim();
                    const val = parts[1]?.trim();
                    await expectLocator.toHaveCSS(prop, val);
                } else {
                    const assertionFunc = (expectLocator as any)[step.assertion];
                    if (typeof assertionFunc === 'function') {
                        const noValueNeeded = ['toBeVisible', 'toBeHidden', 'toBeEnabled', 'toBeDisabled'];
                        if (step.value && !noValueNeeded.includes(step.assertion)) {
                            await assertionFunc.call(expectLocator, step.value);
                        } else {
                            await assertionFunc.call(expectLocator);
                        }
                    }
                }
            }
        }

        else if ((step.action === 'see' || step.action === 'visible')) {
            if (!locator) {
                throw new Error(`Action "${step.action}" requires a selector.`);
            }
            await expect(locator).toBeVisible();
        }
    });
}

// --- HYBRID GENERATOR ---
const buildHybridTests = (nodes: any[]) => {
    for (const node of nodes) {
        if (node.type === 'suite') {
            const isSerial = node.isSerial || node.children?.some((child: any) => child.stopOnFailure);
            const describeFn = isSerial ? test.describe.serial : test.describe;
            describeFn(node.name, () => buildHybridTests(node.children || []));
            continue;
        }

        test(`${node.testCategory}: ${node.name} | Status: ${node.expectedStatus ? node.expectedStatus : 'UI Test'}`, async ({ request, browser }) => {

            const context = await browser.newContext();
            await context.addCookies([
                {
                    name: "selenium",
                    value: "1",
                    url: testData.authData.ui.baseUrl
                }
            ]);
            const page = await context.newPage();


            if (node.stopOnFailure) {
                test.info().annotations.push({ type: 'important', description: 'Stop execution on failure' });
            }

            test.setTimeout(180 * 1000 * (node.iterations || 1));

            if (node.testCategory === 'UI') {
                const uiConfig = testData.authData.ui;
                await allure.step("🔐 UI Login", async () => {
                    await loginWithPage(page, uiConfig.baseUrl, uiConfig.login, uiConfig.password);
                });
                for (const step of node.steps || []) {
                    await executeUiStep(page, step, uiConfig.baseUrl);
                }

            } else {
                const apiConfig = testData.authData.api;

                for (let i = 0; i < (node.iterations || 1); i++) {
                    const repeatCount = node.params?.count ? parseInt(node.params.count) : 1;
                    const batchSize = ['LOAD_CORRESPONDENCE', 'GENERATE_PDF_ALL'].includes(node.action) ? 8 : 1;

                    for (let k = 0; k < repeatCount; k += batchSize) {
                        const batchPromises = [];
                        for (let j = 0; j < batchSize && (k + j) < repeatCount; j++) {
                            batchPromises.push((async (index) => {
                                const body = node.body ? JSON.parse(JSON.stringify(node.body)) : {};
                                const params = node.params ? JSON.parse(JSON.stringify(node.params)) : {};
                                if (params.count) delete params.count;

                                const action = apiActions[node.action];
                                if (action?.before) action.before(body, params);

                                let endpoint = node.endpoint;
                                if (params) Object.keys(params).forEach(key => endpoint = endpoint.replace(`{${key}}`, params[key]));

                                const response = await (request as any)[(node.method || 'POST').toLowerCase()](
                                    `${apiConfig.baseUrl}${endpoint}`,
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


                                    const fieldsToCheck = node.haveFields || node.expectedFields;
                                    if (fieldsToCheck) {

                                        await assertHasFields(resBody, fieldsToCheck);
                                    }


                                    if (node.expectedValues) {
                                        await assertFieldValues(resBody, node.expectedValues);
                                    }

                                    if (action?.after) action.after(resBody, params);
                                    if (index % 500 === 0) console.log(`[API] ${node.action} progress: ${index + 1}/${repeatCount}`);
                                }
                            })(k + j));
                        }
                        await Promise.all(batchPromises);
                    }
                }
            }
        });
    }
};

// --- RUNNER ---
test.describe('Hybrid Root Suite', () => {
    test.beforeAll(async ({ request }) => {

        const apiConfig = testData.authData.api;
        if (apiConfig.login && apiConfig.password) {
            const token = await login(request, apiConfig, apiConfig.endpoint);
            process.env.AUTH_TOKEN = token;
            console.log("✅ API Authentication successful");
        } else {
            console.warn("⚠️ API credentials missing");
        }
    });

    buildHybridTests(testData.testTree);
});