import { expect, test, Page, Locator } from '@playwright/test';
import { faker } from '@faker-js/faker';
import * as allure from "allure-js-commons";

import { assertStatus, assertHasFields, assertFieldValues } from '../Services/Asserts';
import { bagsPack, createBag, createDispatch, dispatchesPack, login } from '../Services/service';
import { loginWithPage } from '../Services/service';
import testData from './tests.json';
import { apiActions } from '../Services/ApiActions';
import { executeUiStep } from '../Services/uiActions';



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

            test.setTimeout(30 * 1000 * (node.iterations || 1));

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
                      

                                const queryParams = { ...params };

                                if (queryParams) {
                                    Object.keys(queryParams).forEach(key => {
                                        const placeholder = `{${key}}`;

                                        if (endpoint.includes(placeholder)) {
                                            endpoint = endpoint.replace(placeholder, queryParams[key]);

                                            delete queryParams[key];
                                        }
                                    });
                                }

                                const response = await (request as any)[(node.method || 'POST').toLowerCase()](
                                    `${apiConfig.baseUrl}${endpoint}`,
                                    {
                                        data: body,
                            
                                        params: queryParams,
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

const clean = (url: string) => url.replace(/^https?:\/\/|\/$/g, '');

// --- RUNNER ---
test.describe(`🚀 API[ ${clean(testData.authData.api.baseUrl)} ] | UI[ ${clean(testData.authData.ui.baseUrl)} ]`, () => {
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