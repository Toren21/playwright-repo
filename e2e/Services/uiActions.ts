import { expect, Page, Locator, APIRequestContext } from '@playwright/test';
import * as allure from "allure-js-commons";
import { Storage } from './testStorage';
import { bagsPack, createBag, createDispatch, dispatchesPack } from './service';

const getBagData = async (baseUrl: string, bagCode: string) => {
    const response = await fetch(`${baseUrl}/API/bags/${bagCode}`, {
        method: 'GET'
    });

    if (!response.ok) {
        throw new Error(`Ошибка при запросе: ${response.status}`);
    }

    const bagData = await response.json();
    return bagData;
};

async function fetchEntity(request: APIRequestContext, url: string, formData: any, cookieString: string, userAgent: string) {
    const response = await request.post(url, {
        form: formData,
        headers: {
            'Cookie': cookieString,
            'User-Agent': userAgent,
        }
    });

    if (!response.ok()) throw new Error(`API Error: ${response.status()}`);

    const rawText = await response.text();
    const jsonString = rawText.replace(/<[^>]*>/g, '').trim();
    return JSON.parse(jsonString);
}

export async function executeUiStep(page: Page, step: any, baseUrl: string = '', request: APIRequestContext) {
    let locator: Locator | null = null;

    if (step.selector) {
        if (step.selector.includes('|')) {
            const [selector, index] = step.selector.split('|');
            locator = page.locator(selector).nth(parseInt(index, 10));
        } else {
            locator = page.locator(step.selector);
        }
    };


    //---------- Acions logs ------------

    const standardPlaywrightActions = ['click', 'fill', 'check', 'goto', 'hover', 'press', 'evaluate', 'waitFor', 'see', 'openDropdown', 'visible',
        'fillInput'];

    if (!standardPlaywrightActions.includes(step.action)) {

        if (!Storage.logActions) {
            Storage.logActions = [];
        }

        Storage.logActions.push(
            step.action,

        );
    }
    //-----------------------------------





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
                console.log(Storage.uiStorage);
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
            case 'waitFor': {
                if (locator) {
                    await locator.waitFor({ state: 'visible' });
                } else {
                    await page.waitForTimeout(parseInt(step.value) || 1000);
                }
                break;
            }

            //----------------------------------------------

            case 'openDropdown': {
                await expect(page.locator(step.selector)).toBeVisible();
                await page.locator(step.selector).evaluate((node: any) => node.classList.add('open'));
                break;
            }
            case 'barecodeAssign': {
                let letterBarecode = await page.locator('#correspondenceOutgoingTbody > tr:nth-child(1) > td:nth-child(1)').innerText();
                let letterCode = (
                    await page
                        .locator('#correspondenceOutgoingTbody > tr:nth-child(1) > td:nth-child(6) [data-correspondence-code]')
                        .getAttribute('data-correspondence-code')
                )!;
                console.log("Original letterCode:", letterCode);
                letterCode = letterCode.trim().replace(/\n/g, '');
                letterBarecode = letterBarecode.trim().replace(/\n/g, '');
                Storage.uiStorage.letterBarecode = letterBarecode;
                Storage.uiStorage.letterCode = letterCode;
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
                    throw new Error("Не удалось прочитать данные для создания депеши.");
                }

                Storage.uiStorage.dispatchCodes = await createDispatch(page, dispatchData, baseUrl);
                console.log("Dispatch codes saved to Storage.uiStorage:", Storage.uiStorage.dispatchCodes);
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
                    throw new Error("Не удалось прочитать данные для создания мешка.");
                }

                Storage.uiStorage.bagCode = await createBag(page, bagData, Storage.uiStorage, baseUrl);




                console.log("Bag code saved to Storage:", Storage.uiStorage.bagCode);
                break;
            }
            case 'bagsPacking': {
                await bagsPack(page, baseUrl);
                break;
            }
            case 'dispatchsPacking': {
                await dispatchesPack(page, baseUrl);
                break;
            }
            case 'fillInput': {
                console.log('Filling input with value:', step.value);
                switch (step.value) {
                    case 'barecode': {
                        await page.locator(step.selector).fill(Storage.uiStorage.letterBarecode);
                        await page.locator(step.selector).press('Enter');
                        const recordsCount = await page.locator('#correspondenceTable > tbody > tr').count();
                        expect(recordsCount).toBe(2);
                        await expect(page.locator('#correspondenceTable > tbody > tr:nth-child(1) > td:nth-child(2)')).toContainText(Storage.uiStorage.letterBarecode);
                        break;
                    }
                    case 'bagcode': {
                        // Если сюда придет объект (исправлено выше), то скрипт упал бы
                        await page.locator(step.selector).fill(String(Storage.uiStorage.bagCode));
                        await page.locator(step.selector).press('Enter');
                        await expect(page.locator('#bagsTable > tbody > tr')).toHaveCount(2);
                        break;
                    }
                    case 'dispatchcode': {
                        await page.locator(step.selector).fill(Storage.uiStorage.dispatchCodes.dispatchCode);
                        await page.locator(step.selector).press('Enter');
                        const recordsCount = await page.locator('#dispatchTable > tbody > tr').count();
                        expect(recordsCount).toBe(2);
                        break;
                    }
                    case 'search_corr': {
                        await page.locator(step.selector).fill(Storage.uiStorage.letterBarecode);
                        await page.locator(step.selector).press('Enter');
                        break;
                    }
                }
                break;
            }
            case 'cleaning': {
                let i = 0;
                while (true) {
                    await expect(page.locator('#correspondenceOutgoingTbody > tr:nth-child(1) > td:nth-child(6) > div')).toBeVisible();
                    await page.click('#correspondenceOutgoingTbody > tr:nth-child(1) > td:nth-child(6) > div');
                    await page.fill('#confirm_message', 'cleaning-delete');
                    await page.click('#btnPromptConfirm');
                    console.log('Удаление записи...' + i++);
                }
                break; // У тебя тут бесконечный цикл `while(true)`, будь осторожен с ним.
            }
            case 'checkDocuments': {
                const docs = await page.locator(step.selector + ' a').all();

                for (const element of docs) {
                    console.log(await element.getAttribute('href'));
                }

                break;
            }
            case 'getEntity': {
                const cookies = await page.context().cookies();
                const cookieString = cookies.map(c => `${c.name}=${c.value}`).join('; ');
                const userAgent = await page.evaluate(() => navigator.userAgent);


                const apiUrl = `${baseUrl.replace(/\/$/, '')}/entities/getData`;

                try {
                    switch (step.value) {
                        case 'correspondence_code': {
                            const formData = {
                                "action": "correspondence",
                                [step.value]: Storage.uiStorage.letterCode
                            };

                            const resJson = await fetchEntity(request, apiUrl, formData, cookieString, userAgent);


                            if (resJson?.success && resJson.data) {
                                const entityData = Array.isArray(resJson.data) ? resJson.data[0] : resJson.data;
                                console.log("Success Parsed Correspondence:", entityData?.correspondence_code);
                                Storage.uiStorage.lastEntity = entityData;
                            }
                            break;
                        }
                        case 'bag_code': {

                            let safeBagCode = Storage.uiStorage.bagCode;
                            if (typeof safeBagCode === 'object' && safeBagCode !== null) {
                                safeBagCode = (safeBagCode as any).bagCode || (safeBagCode as any).bag_code;
                            }

                            const formData = {
                                "action": "bags",
                                [step.value]: safeBagCode
                            };

                            const resJson = await fetchEntity(request, apiUrl, formData, cookieString, userAgent);


                            if (resJson?.success && resJson.data) {
                                const entityData = Array.isArray(resJson.data) ? resJson.data[0] : resJson.data;
                                console.log("Success Parsed Bag:", entityData?.bag_code);
                                Storage.uiStorage.lastEntity = entityData;
                            } else {
                                console.error("Data parsing failed or success is false", resJson);
                            }
                            break;
                        }
                        case 'dispatch_code': {

                            let safeDispatchCode = Storage.uiStorage.dispatchCodes.dispatchCode;
                            if (typeof safeDispatchCode === 'object' && safeDispatchCode !== null) {
                                safeDispatchCode = (safeDispatchCode as any).dispatchCode || (safeDispatchCode as any).dispatch_code;
                            }

                            const formData = {
                                "action": "dispatch",
                                [step.value]: safeDispatchCode
                            };

                            const resJson = await fetchEntity(request, apiUrl, formData, cookieString, userAgent);


                            if (resJson?.success && resJson.data) {
                                const entityData = Array.isArray(resJson.data) ? resJson.data[0] : resJson.data;
                                console.log("Success Parsed Bag:", entityData?.bag_code);
                                Storage.uiStorage.lastEntity = entityData;
                            } else {
                                console.error("Data parsing failed or success is false", resJson);
                            }
                            break;
                        }

                    }
                } catch (e: any) {
                    console.error(`[getEntity] Error for ${step.value}:`, e.message);
                }
                break;
            }
            case 'corrModalSearch': {
                await allure.step("Open search modal", async () => {
                    await page.fill('#filter-form > div > div.col-md-6.col-md-offset-2 > input', Storage.uiStorage.lastEntity.barcode);
                    await page.press('#filter-form > div > div.col-md-6.col-md-offset-2 > input', 'Enter');
                    await expect(page.locator(`#${Storage.uiStorage.lastEntity.correspondence_code} > td:nth-child(2) > a`)).toBeVisible();
                    await page.click(`#${Storage.uiStorage.lastEntity.correspondence_code} > td:nth-child(2) > a`);

                    await allure.step("Testing search modal (Data verification)", async () => {
                        const entity = Storage.uiStorage.lastEntity;

                        await expect(page.locator('#correspondence_code')).toBeVisible();
                        await expect(page.locator('#correspondence_code')).toHaveText(String(entity.correspondence_code));
                        await expect(page.locator('#office')).toBeVisible();
                        await expect(page.locator('#office')).toHaveText(String(entity.office_code));
                        await expect(page.locator('#agent')).toBeVisible();
                        await expect(page.locator('#agent')).toHaveText(String(entity.agent_code));
                        await expect(page.locator('#barcode')).toBeVisible();
                        await expect(page.locator('#barcode')).toHaveText(String(entity.barcode));

                        // --- Вес и Цены ---
                        await expect(page.locator('#weight')).toBeVisible();
                        await expect(page.locator('#weight')).toHaveText(String(entity.weight));
                        await expect(page.locator('#price').nth(2)).toBeVisible();
                        await expect(page.locator('#price').nth(2)).toHaveText(String(entity.price));
                        await expect(page.locator('#price').nth(0)).toBeVisible();
                        await expect(page.locator('#price').nth(0)).toHaveText(String(entity.rpm_amount));
                        await expect(page.locator('#dataListContainer > table > tbody > tr:nth-child(4) > td.text-right > b')).toBeVisible();
                        await expect(page.locator('#dataListContainer > table > tbody > tr:nth-child(4) > td.text-right > b')).toHaveText(String(entity.extra_price));

                        // --- Отправитель ---
                        await expect(page.locator('#SenderName')).toBeVisible();
                        await expect(page.locator('#SenderName')).toHaveText(String(entity.sender_fname));
                        await expect(page.locator('#sender_city_country')).toBeVisible();
                        await expect(page.locator('#sender_city_country')).toHaveText(String(entity.sender_country_code));

                        // --- Получатель ---
                        await expect(page.locator('#receiver_name')).toBeVisible();
                        await expect(page.locator('#receiver_name')).toHaveText(String(entity.destination_fname));
                        await expect(page.locator('#receiver_city_country')).toBeVisible();
                        await expect(page.locator('#receiver_city_country')).toHaveText(String(entity.destination_city + ' ' + entity.destination_country_code));
                        await expect(page.locator('#receiver_zipcode')).toBeVisible();
                        await expect(page.locator('#receiver_zipcode')).toHaveText(String(entity.destination_zip));
                        await expect(page.locator('#receiver_address')).toBeVisible();
                        await expect(page.locator('#receiver_address')).toHaveText(String(entity.destination_address));

                        // --- Габариты ---
                        await expect(page.locator('#dataListContainer').nth(1).locator('tr').nth(1).locator('td').nth(0)).toBeVisible();
                        await expect(page.locator('#dataListContainer').nth(1).locator('tr').nth(1).locator('td').nth(0)).toHaveText(String(entity.length));
                        await expect(page.locator('#dataListContainer').nth(1).locator('tr').nth(1).locator('td').nth(1)).toBeVisible();
                        await expect(page.locator('#dataListContainer').nth(1).locator('tr').nth(1).locator('td').nth(1)).toHaveText(String(entity.width));
                        await expect(page.locator('#dataListContainer').nth(1).locator('tr').nth(1).locator('td').nth(2)).toBeVisible();
                        await expect(page.locator('#dataListContainer').nth(1).locator('tr').nth(1).locator('td').nth(2)).toHaveText(String(entity.height));

                        // --- Даты и Данные ---
                        await expect(page.locator('#registered_date')).toBeVisible();
                        await expect(page.locator('#registered_date')).toHaveText(String(entity.registered_date));
                        await expect(page.locator('#user')).toBeVisible();
                        await expect(page.locator('#user')).toHaveText(String(entity.user_code));
                        await expect(page.locator('#dataListContainer > table > tbody > tr:nth-child(1) > th:nth-child(4) > b')).toBeVisible();
                        await expect(page.locator('#dataListContainer > table > tbody > tr:nth-child(1) > th:nth-child(4) > b')).toHaveText(String(entity.attachments_currency_code));
                        await expect(page.locator('#mail-format')).toBeVisible();
                        await expect(page.locator('#mail-format')).toHaveText(String(entity.mail_format));
                        await expect(page.locator('div.col-md-8.dividedRows.inp_form > div:nth-child(2) > div.col-md-6.dividedRows.inp_form > div > p')).toBeVisible();
                        await expect(page.locator('div.col-md-8.dividedRows.inp_form > div:nth-child(2) > div.col-md-6.dividedRows.inp_form > div > p')).toHaveText(String(entity.phones));
                    });
                });
                break;
            }
            case 'bagModalSearch': {
                await allure.step("Open search modal", async () => {
                    await page.fill('#filter-form > div > div.col-md-6.col-md-offset-2 > input', Storage.uiStorage.letterBarecode);
                    await page.press('#filter-form > div > div.col-md-6.col-md-offset-2 > input', 'Enter');
                    await expect(page.locator(`#${Storage.uiStorage.letterCode} > td:nth-child(3) > a`)).toBeVisible();
                    await page.click(`#${Storage.uiStorage.letterCode} > td:nth-child(3) > a`);
                });

                await allure.step("Testing search modal (Data verification)", async () => {
                    const entity = Storage.uiStorage.lastEntity;

                    await expect(page.locator('#bag_code')).toHaveText(entity.bag_code);

                    const s9Regex = new RegExp(entity.s9_code.split('').join('\\s*'));
                    const s9Locator = page.locator(`#tab_${entity.bag_code} p b`).filter({ hasText: s9Regex });

                    await expect(s9Locator).toBeVisible();
                    await expect(s9Locator).toHaveText(s9Regex);

                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(15) > div:nth-child(1) > div > p > b`)).toHaveText(entity.agent_code);
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(15) > div:nth-child(2) > div > p > b`)).toHaveText(entity.user_code);
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div.panel.panel-default > table > tbody > tr > td:nth-child(1)`)).toHaveText(entity.receptacle_type);

                    // --- Весовые показатели ---
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(13) > div:nth-child(2) > div > p > b`)).toHaveText(String(entity.weight));
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(13) > div:nth-child(1) > div > p > b`)).toHaveText(String(entity.weight_net));

                    // --- Количественные показатели ---
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(11) > div:nth-child(2) > div > p > b`)).toHaveText(String(entity.items_count));
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(12) > div:nth-child(1) > div > p > b`)).toHaveText(String(entity.corr_ux_count));
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(12) > div:nth-child(2) > div > p > b`)).toHaveText(String(entity.corr_ur_count));

                    // --- Классификация почты ---
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(9) > div > div > p > b`)).toContainText(entity.country_code);
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div.panel.panel-default > table > tbody > tr > td:nth-child(2)`)).toContainText('(' + entity.mail_category_code + ')');
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div.panel.panel-default > table > tbody > tr > td:nth-child(3)`)).toHaveText(entity.subcategory_code);
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(6) > div:nth-child(2) > div > p > b`)).toHaveText(entity.mail_format);

                    // --- Направления (IMPC) ---
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(3) > p > b`)).toContainText(entity.impc_from_code);
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(3) > p > b`)).toContainText(entity.impc_to_code);

                    // --- Даты и статусы ---
                    await expect(page.locator(`#tab_${entity.bag_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(10) > div:nth-child(2) > div > small`))
                        .toHaveText(entity.is_final === '1' ? 'Да' : 'Нет');
                });
                break;
            }
            case 'dispatchModalSearch': {

                await allure.step("Open search modal", async () => {
                    await page.fill('#filter-form > div > div.col-md-6.col-md-offset-2 > input', Storage.uiStorage.letterBarecode);
                    await page.press('#filter-form > div > div.col-md-6.col-md-offset-2 > input', 'Enter');
                    await expect(page.locator(`#${Storage.uiStorage.letterCode} > td:nth-child(3) > a`)).toBeVisible();
                    await page.click(`#${Storage.uiStorage.letterCode} > td:nth-child(4) > a`);
                });

                await allure.step("Testing search modal (Data verification)", async () => {
                    const entity = Storage.uiStorage.lastEntity;

                    await allure.step("Verify dispatch_code", async () => {
                        await expect(page.locator('#dispatch_code')).toHaveText(String(entity.dispatch_code));
                    });

                    await allure.step("Verify agent_code", async () => {
                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(11) > div:nth-child(1) > div > p`)).toHaveText(String(entity.agent_code));
                    });

                    await allure.step("Verify s8_code", async () => {
                        const s8 = String(entity.s8_code);

                        const formattedS8Code = `${s8.slice(0, 6)} ${s8.slice(6, 12)} ${s8.slice(12, 13)} ${s8.slice(13, 15)} ${s8.slice(15, 16)} ${s8.slice(16)}`;

                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div.form-group.text-bold > p`))
                            .toHaveText(formattedS8Code);
                    });

                    await allure.step("Verify dispatch_number", async () => {
                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(5) > div.col-md-6.dividedRows.inp_form > div > p`)).toHaveText(String(entity.dispatch_number));
                    });

                    await allure.step("Verify weight", async () => {

                        const formattedWeight = String(Number(entity.weight));

                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(6) > div:nth-child(1) > div > p`))
                            .toHaveText(formattedWeight);
                    });


                    await allure.step("Verify bags_count", async () => {
                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(6) > div:nth-child(2) > div > p`)).toHaveText(String(entity.bags_count));
                    });

                    await allure.step("Verify registered_date", async () => {
                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(8) > div:nth-child(1) > div > p`)).toHaveText(String(entity.registered_date));
                    });

                    await allure.step("Verify sent_date", async () => {
                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(8) > div:nth-child(2) > div > p`)).toHaveText(String(entity.sent_date));
                    });

                    await allure.step("Verify user_code", async () => {
                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(11) > div:nth-child(2) > div > p`)).toHaveText(String(entity.user_code));
                    });

                    await allure.step("Verify mail_format", async () => {
                        await expect(page.locator(`#tab_${entity.dispatch_code} > div > div.col-md-4.dividedRows.inp_form > div:nth-child(9) > div:nth-child(2) > div > p > b`)).toHaveText(String(entity.mail_format));
                    });

                    await allure.step("Verify bulk_mail", async () => {

                        const expectedText = entity.bulk_mail == '1' ? 'Да' : 'Нет';

                        await expect(page.locator(`#bulk-mail > small`))
                            .toHaveText(expectedText);
                    });


                });
                break;


            };
            case 'consigmentModal': {


                break;
            }
        }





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
    });
}