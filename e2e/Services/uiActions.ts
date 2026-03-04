import { expect, Page, Locator } from '@playwright/test';
import * as allure from "allure-js-commons";

import { bagsPack, createBag, createDispatch, dispatchesPack } from './service';

export const uiStorage = {
    letterBarecode: '',
    letterCode: '',
    dispatchCodes: {
        dispatchCode: '',
        dispatchS8: ''
    },
    bagCode: ''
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
                console.log(uiStorage);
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
                    throw new Error("Не удалось прочитать данные для создания депеши.");
                }


                uiStorage.dispatchCodes = await createDispatch(page, dispatchData, baseUrl);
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
                    throw new Error("Не удалось прочитать данные для создания мешка.");
                }


                uiStorage.bagCode = await createBag(page, bagData, uiStorage, baseUrl);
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
                    case 'barecode':
                        {
                            await page.locator(step.selector).fill(uiStorage.letterBarecode);
                            await page.locator(step.selector).press('Enter');
                            const recordsCount = await page.locator('#correspondenceTable > tbody > tr').count();
                            expect(recordsCount).toBe(2);
                            await expect(page.locator('#correspondenceTable > tbody > tr:nth-child(1) > td:nth-child(2)')).toContainText(uiStorage.letterBarecode);
                            break;
                        }

                    case 'bagcode':
                        {
                            await page.locator(step.selector).fill(uiStorage.bagCode);
                            await page.locator(step.selector).press('Enter');
                            const recordsCount = await page.locator('#bagsTable > tbody > tr').count();
                            expect(recordsCount).toBe(2);

                            break;
                        }

                    case 'dispatchcode':
                        {
                            await page.locator(step.selector).fill(uiStorage.dispatchCodes.dispatchCode);
                            await page.locator(step.selector).press('Enter');
                            const recordsCount = await page.locator('#dispatchTable > tbody > tr').count();
                            expect(recordsCount).toBe(2);

                            break;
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