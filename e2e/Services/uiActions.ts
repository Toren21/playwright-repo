import { expect, Page, Locator } from '@playwright/test';
import * as allure from "allure-js-commons";
import { Storage } from './testStorage';
import { bagsPack, createBag, createDispatch, dispatchesPack } from './service';
import { request } from 'http';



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


export async function executeUiStep(page: Page, step: any, baseUrl: string = '') {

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
            case 'waitFor':
                {
                    if (locator) {
                        await locator.waitFor({ state: 'visible' });
                    } else {
                        await page.waitForTimeout(parseInt(step.value) || 1000);
                    }
                    break;
                }
            case 'openDropdown': {
                await expect(page.locator(step.selector)).toBeVisible();
                await page.locator(step.selector).evaluate((node: any) => node.classList.add('open'));
                break;
            }
            case 'barecodeAssign': {
                let letterBarecode = await page.locator('#correspondenceOutgoingTbody > tr:nth-child(1) > td:nth-child(1)').innerText();
                let letterCode = (
                    await page
                        .locator('#correspondenceOutgoingTbody > tr:nth-last-child(2) > td:nth-child(6) [data-correspondence-code]')
                        .getAttribute('data-correspondence-code')
                )!;
                console.log(letterCode);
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
                    console.log("Пришло в value:", rawValue);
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
                    console.log("Пришло в value:", rawValue);
                    throw new Error("Не удалось прочитать данные для создания мешка.");
                }


                Storage.uiStorage.bagCode = await createBag(page, bagData, Storage.uiStorage, baseUrl);
                break;
            }
            case 'bagsPacking': {

                await bagsPack(page, baseUrl);
                break;
            }
            case 'dispatchsPacking': {

                await dispatchesPack(page, baseUrl);
                console.log(Storage.uiStorage);

                break;
            }
            case 'fillInput': {
                console.log('Filling input with value:', step.value);
                switch (step.value) {
                    case 'barecode':
                        {
                            await page.locator(step.selector).fill(Storage.uiStorage.letterBarecode);
                            await page.locator(step.selector).press('Enter');
                            const recordsCount = await page.locator('#correspondenceTable > tbody > tr').count();
                            expect(recordsCount).toBe(2);
                            await expect(page.locator('#correspondenceTable > tbody > tr:nth-child(1) > td:nth-child(2)')).toContainText(Storage.uiStorage.letterBarecode);
                            break;
                        }

                    case 'bagcode':
                        {
                            await page.locator(step.selector).fill(Storage.uiStorage.bagCode);
                            await page.locator(step.selector).press('Enter');
                            //const recordsCount = await page.locator('#bagsTable > tbody > tr').count();
                            await expect(page.locator('#bagsTable > tbody > tr')).toHaveCount(2);
                            break;
                        }

                    case 'dispatchcode':
                        {
                            await page.locator(step.selector).fill(Storage.uiStorage.dispatchCodes.dispatchCode);
                            await page.locator(step.selector).press('Enter');
                            const recordsCount = await page.locator('#dispatchTable > tbody > tr').count();
                            expect(recordsCount).toBe(2);

                            break;
                        }
                    case 'search_corr' :
                        {
                            await page.locator(step.selector).fill(Storage.uiStorage.letterBarecode);
                            await page.locator(step.selector).press('Enter');

                        }

                }




                break;

            }
            case 'cleaning': {
                let i = 0
                while (true) {
                    await expect(page.locator('#correspondenceOutgoingTbody > tr:nth-child(1) > td:nth-child(6) > div')).toBeVisible();
                    await page.click('#correspondenceOutgoingTbody > tr:nth-child(1) > td:nth-child(6) > div');
                    await page.fill('#confirm_message', 'cleaning-delete');
                    await page.click('#btnPromptConfirm');
                    console.log('Удаление записи...' + i++);
                }

                break;
            }
            case 'checkDocuments': {

                const docs = await page.locator(step.selector + ' a').all();
                
                
                docs.forEach(async element => {
                    console.log(await element.getAttribute('href'));
                });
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