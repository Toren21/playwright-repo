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

    const buildFilteredTree = (nodes: TestNode[], isParentTagged = false): TestNode[] => {
        return nodes
            .map(node => {

                const currentIsTagged = node.name ? node.name.includes('@') : false;

                const shouldInclude = currentIsTagged || isParentTagged;

                if (node.type === 'suite' && node.children) {

                    const filteredChildren = buildFilteredTree(node.children, shouldInclude);


                    if (shouldInclude || filteredChildren.length > 0) {
                        return {
                            ...node,
                            children: filteredChildren
                        } as TestNode;
                    }
                } else if (node.type === 'test' && shouldInclude) {

                    return { ...node } as TestNode;
                }
                return null;
            })
            .filter((n): n is TestNode => n !== null);
    };

    const treeData = buildFilteredTree(testTree);

    try {
        await fetch('http://192.168.1.95:3000/api/tagged-tests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tree: treeData })
        });
        console.log(`📋 [History] Структурная карта тегов отправлена (с учетом вложенности)`);
    } catch (e: any) {
        console.warn(`❌ [History Server] Ошибка отправки дерева: ${e.message}`);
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
        const isBotActive = node.name.includes('@Bot') || inheritBot;
        const currentPath = parentPath ? `${parentPath} / ${node.name}` : node.name;

        if (node.type === 'suite') {
            const hasDirectTests = node.children?.some((child: any) => child.type === 'test');

            if (hasDirectTests) {
                test(`${node.name}`, async ({ request, browser }, testInfo) => {
                    const context = await browser.newContext();
                    // Добавляем куки один раз на весь тест
                    await context.addCookies([{ name: "selenium", value: "1", url: testData.authData.ui.baseUrl }]);
                    const page = await context.newPage();
                    
                    test.setTimeout(node.children.length * 60000 * (node.iterations || 1));

                    // --- ЕДИНЫЙ ЛОГИН ПЕРЕД ШАГАМИ ---
                    // Если в сценарии есть хотя бы один UI шаг, логинимся один раз тут
                    const hasUiSteps = node.children.some((child: { testCategory: string; }) => child.testCategory === 'UI');
                    if (hasUiSteps) {
                        await test.step('Initial UI Login', async () => {
                            await loginWithPage(page, testData.authData.ui.baseUrl, testData.authData.ui.login, testData.authData.ui.password);
                        });
                    }

                    try {
                        // Выполняем все шаги последовательно в рамках одной сессии
                        await executeAsSteps(node.children || [], { request, page, currentPath, isBotActive, testInfo });
                    } finally {
                        await context.close();
                    }
                });
            } else {
                test.describe(node.name, () => {
                    buildHybridTests(node.children || [], currentPath, isBotActive);
                });
            }
            continue;
        }
    }
};

async function executeAsSteps(nodes: any[], context: any) {
    const { request, page, currentPath, isBotActive } = context;

    for (const node of nodes) {
        await test.step(`${node.testCategory || 'API'}: ${node.name}`, async () => {
            let lastRequest: any = { method: node.method || 'POST', url: '', body: null };
            let lastResponse: any = { code: 0, data: null };
            let totalRequests = 0;
            const startTime = performance.now();

            try {
                if (node.testCategory === 'UI') {
                    // Теперь здесь ТОЛЬКО действия, без повторного логина
                    for (const step of node.steps || []) {
                        await executeUiStep(page, step, testData.authData.ui.baseUrl);
                    }
                    totalRequests = node.steps?.length || 1;
                } else {
                    // --- ЛОГИКА API (BATTCH / LOAD / ITERATIONS) ---
                    const apiConfig = testData.authData.api;
                    const isLoadAction = node.action?.includes('LOAD_CORRESPONDENCE') || node.action?.includes('GENERATE');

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

                                    if (action?.before) action.before(body, params);

                                    let endpoint = node.endpoint || '';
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
                                        try { resBody = JSON.parse(rawText); } catch { resBody = rawText; }
                                    } else if (contentType.includes('text/html')) {
                                        const titleMatch = rawText.match(/<title>(.*?)<\/title>/i);
                                        resBody = { type: 'HTML_ERROR', title: titleMatch ? titleMatch[1] : "Error Page" };
                                    } else {
                                        resBody = rawText || "Empty Response";
                                    }

                                    totalRequests++;
                                    
                                    if (totalRequests === 1) {
                                        lastRequest = { method: node.method, url: fullUrl, body: body };
                                        lastResponse = { code: response.status(), data: resBody };
                                    }

                                    await assertStatus(response, node.expectedStatus);
                                    if (response.ok() && action?.after) action.after(resBody, params);
                                    if (node.haveFields) await assertHasFields(response, node.haveFields);
                                })(k + j));
                            }
                            await Promise.all(batchPromises);
                        }
                    }
                }
            } catch (error) {
                await allure.attachment("Request Info", JSON.stringify(lastRequest, null, 2), "application/json");
                await allure.attachment("Response Info", JSON.stringify(lastResponse, null, 2), "application/json");
                throw error; 
            } finally {
                const endTime = performance.now();
                if (isBotActive) {
                    console.log(`📊 [Step] ${node.name} - Time: ${((endTime - startTime) / 1000).toFixed(2)}s`);
                }
            }
        });
    }
}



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

