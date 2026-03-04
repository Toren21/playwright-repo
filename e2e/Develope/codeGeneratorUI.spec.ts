import { expect, test, Page, Locator } from '@playwright/test';
import { faker } from '@faker-js/faker';
import * as allure from "allure-js-commons";

import { assertStatus, assertHasFields, assertFieldValues } from '../Services/Asserts';
import { bagsPack, createBag, createDispatch, dispatchesPack, login } from '../Services/service';
import { loginWithPage } from '../Services/service';
import testData from './tests.json';
import { apiActions } from '../Services/ApiActions';
import { executeUiStep } from '../Services/uiActions';
import { log } from 'console';


/**
 * Вспомогательная функция для отправки результатов на сервер.
 */
const currentRunId = `Run ${new Date().toLocaleTimeString()}`;

interface TestNode {
    name: string;
    type: string;
    children?: TestNode[];
    [key: string]: any;
}

const sendTaggedTestsToHistory = async (testTree: TestNode[]) => {

    const buildFilteredTree = (nodes: TestNode[]): TestNode[] => {
        return nodes
            .map(node => {

                if (node.type === 'suite' && node.children) {
                    const filteredChildren = buildFilteredTree(node.children);
                    if (filteredChildren.length > 0) {
                        return {
                            name: node.name,
                            type: 'suite',
                            children: filteredChildren
                        } as TestNode;
                    }
                } else if (node.name && node.name.includes('@')) {
                    return {
                        name: node.name,
                        type: node.type || 'test'
                    } as TestNode;
                }
                return null;
            })
            .filter((n): n is TestNode => n !== null);
    };

    const treeData = buildFilteredTree(testTree as any);

    try {
        await fetch('http://192.168.1.95:3000/api/tagged-tests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tree: treeData })
        });
        console.log(`📋 [History] Структурная карта тегов отправлена`);
    } catch (e: any) {
        console.warn(`❌ [History Server] Ошибка: ${e.message}`);
    }
};

const sendTestResultToHistory = async (nodeName: string, status: string, requestData: any, responseData: any, folderPath: string) => {
    try {
        const payload = {
            runId: currentRunId,
            testName: nodeName,
            folderPath: folderPath,
            status: status,
            timestamp: new Date().toISOString(),
            request: requestData,
            response: responseData
        };

        await fetch('http://192.168.1.95:3000/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        console.log(`✅ [History] Отправлено: ${folderPath} -> ${nodeName}`);
    } catch (e: any) {
        console.warn(`❌ [History Server] Ошибка: ${e.message}. Проверь, запущен ли node server.js`);
    }
};

/**
 * Основной генератор тестов.
 * @param nodes - массив элементов из JSON
 * @param parentPath - накопленный путь папок (для сайта)
 * @param inheritBot - флаг, передающий метку @Bot от папки к тестам
 */
const buildHybridTests = (nodes: any[], parentPath: string = "", inheritBot: boolean = false) => {
    for (const node of nodes) {
        const isBotActive = node.name.includes('@Dev') || inheritBot;
        const currentPath = parentPath ? `${parentPath} / ${node.name}` : node.name;

        if (node.type === 'suite') {
            const isSerial = node.isSerial || node.children?.some((child: any) => child.stopOnFailure);
            const describeFn = isSerial ? test.describe.serial : test.describe;
            describeFn(node.name, () => {
                buildHybridTests(node.children || [], currentPath, isBotActive);
            });
            continue;
        }

        test(`${node.testCategory}: ${node.name}`, async ({ request, browser }, testInfo) => {
            let lastRequest: any = { method: node.method || 'POST', url: '', body: null };
            let lastResponse: any = { code: 0, data: null };

            // Новые поля для статистики
            let totalRequests = 0;
            const startTime = performance.now();

            const context = await browser.newContext();
            await context.addCookies([{ name: "selenium", value: "1", url: testData.authData.ui.baseUrl }]);
            const page = await context.newPage();

            test.setTimeout(24 * 3600000 * (node.iterations || 1));

            try {
                if (node.testCategory === 'UI') {
                    lastRequest.url = `${testData.authData.ui.baseUrl} (UI)`;
                    await loginWithPage(page, testData.authData.ui.baseUrl, testData.authData.ui.login, testData.authData.ui.password);
                    for (const step of node.steps || []) {
                        await executeUiStep(page, step, testData.authData.ui.baseUrl);
                    }
                    totalRequests = node.steps?.length || 1;
                } else {
                    const apiConfig = testData.authData.api;
                    const isLoadAction = node.action?.includes('TRACK_GET') || node.action?.includes('GENERATE');

                    for (let i = 0; i < (node.iterations || 1); i++) {
                        const repeatCount = node.params?.count ? parseInt(node.params.count) : 1;
                        const batchSize = isLoadAction ? 8 : 1;

                        for (let k = 0; k < repeatCount; k += batchSize) {
                            const batchPromises = [];
                            for (let j = 0; j < batchSize && (k + j) < repeatCount; j++) {
                                batchPromises.push((async (index) => {
                                    const body = node.body ? JSON.parse(JSON.stringify(node.body)) : {};
                                    const params = node.params ? JSON.parse(JSON.stringify(node.params)) : {};
                                    const action = apiActions[node.action];

                                    //if (action?.before) action.before(body, params);
                                    if (action?.before) {
                                        await action.before(body, params, request); // Добавляем await и передаем request
                                    }

                                    let endpoint = node.endpoint;
                                    Object.keys(params).forEach(key => {
                                        endpoint = endpoint.replace(`{${key}}`, params[key]);
                                    });

                                    const fullUrl = `${apiConfig.baseUrl}${endpoint}`;

                                    const response = await (request as any)[(node.method || 'POST').toLowerCase()](
                                        fullUrl,
                                        {
                                            data: body,
                                            params: params,
                                            headers: {
                                                'Authorization': `Bearer ${process.env.AUTH_TOKEN}`,
                                                'Content-Type': 'application/json',
                                                'accept': 'application/json'
                                            }
                                        }
                                    );

                                    const rawText = await response.text();
                                    const contentType = response.headers()['content-type'] || '';

                                    let resBody;

                                    if (contentType.includes('application/json')) {
                                        try {
                                            resBody = JSON.parse(rawText);
                                        } catch (e) {
                                            resBody = { error: "Failed to parse JSON", raw: rawText };
                                        }
                                    } else if (contentType.includes('text/html')) {
                                        console.warn(`⚠️ Сервер вернул ошибку в формате HTML (Status: ${response.status()})`);

                                        const titleMatch = rawText.match(/<title>(.*?)<\/title>/i);
                                        const errorTitle = titleMatch ? titleMatch[1] : "HTML Error Page";

                                        console.log(`🔎 Заголовок ошибки из HTML: ${errorTitle}`);
                                        console.log("--- ПОЛНЫЙ HTML ОТВЕТ ---");
                                        console.log(rawText);
                                        console.log("-------------------------");

                                        resBody = {
                                            type: 'HTML_ERROR',
                                            title: errorTitle,
                                            content: rawText
                                        };
                                    } else {
                                        resBody = rawText || "Empty Response Body";
                                    }

                                    totalRequests++;
                                    console.log(`📡 [${index}] ${node.method || 'POST'} ${endpoint} -> Status: ${response.status()}`);


                                    if (totalRequests === 1) {
                                        lastRequest = { method: node.method || 'POST', url: fullUrl, body: body };
                                        lastResponse = { code: response.status(), data: resBody };
                                    }

                                    // ========================================= Assertions ========================================
                                    await assertStatus(response, node.expectedStatus);


                                    if (response.ok() && typeof resBody === 'object') {

                                        if (node.haveFields) {
                                            assertHasFields(resBody, node.haveFields || []);
                                        }


                                        if (node.expectedValues) {
                                            assertFieldValues(resBody, node.expectedValues);
                                        }
                                    }

                                    // ========================================= Post-actions ========================================

                                    if (response.ok() && action?.after) action.after(resBody, params);
                                })(k + j));
                            }
                            await Promise.all(batchPromises);
                        }
                    }
                }
            } catch (error) {
                testInfo.status = 'failed';
                throw error;
            } finally {
                const endTime = performance.now();
                const durationSeconds = ((endTime - startTime) / 1000).toFixed(2);

                if (isBotActive) {
                    console.log(`📊 [Stats] ${node.name} - Total Requests: ${totalRequests}, Duration: ${durationSeconds}s`);
                    const finalStatus = testInfo.status === 'failed' || testInfo.errors.length > 0 ? 'failed' : 'passed';

                    await sendTestResultToHistory(
                        `${node.name} [${totalRequests} req. / ${durationSeconds}s]`,
                        finalStatus,
                        lastRequest,
                        lastResponse,
                        parentPath || "Корень"
                    );
                }
                await context.close();
            }
        });
    }
};
const clean = (url: string) => url.replace(/^https?:\/\/|\/$/g, '');

// --- RUNNER ---
test.describe(`🚀 API[ ${clean(testData.authData.api.baseUrl)} ] | UI[ ${clean(testData.authData.ui.baseUrl)} ]`, () => {
    test.beforeAll(async ({ request }) => {

        await sendTaggedTestsToHistory(testData.testTree);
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

