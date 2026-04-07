import { expect, Page, Locator, APIRequestContext } from '@playwright/test';
import * as allure from "allure-js-commons";
import { Storage } from './testStorage';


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
                await locator?.click({ force: true });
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

            case 'checkPayment': {


                switch (step.value) {
                    case 'bitcoin': {
                        await expect(page.locator(' td:nth-child(2) > img')).toBeVisible();
                        await expect(page.url()).toContain('coinpayments.net');
                        console.log(page.url());

                        break;
                    }
                    case 'ruBanks': {
                        console.log('Текущий URL до действия:', page.url());


                        const failListener = (request: any) => {
                            const url = request.url();
                            if (url.includes('kassa.a') || url.includes('minopay.net')) {
                                console.error(`[Network Error] ${url} | ${request.failure()?.errorText}`);
                            }
                        };
                        page.on('requestfailed', failListener);

                        try {
                            await Promise.all([

                                page.waitForURL(/(kassa\.a|minopay\.net)/, {
                                    waitUntil: 'commit',
                                    timeout: 60000
                                }),

                                locator ? locator.click({ force: true }) : Promise.resolve()
                            ]);

                            console.log('Success redirect to:', page.url());

                        } catch (error) {
                            console.error('Stopped at URL:', page.url());

                            throw error;
                        } finally {
                            page.off('requestfailed', failListener);
                        }

                        break;
                    }
                    // nspk.ru
                    case 'ruSBP': {
                        console.log('Текущий URL до действия:', page.url());


                        const failListener = (request: any) => {
                            const url = request.url();
                            if (url.includes('kassa.ai') || url.includes('nspk.ru')) {
                                console.error(`[Network Error] ${url} | ${request.failure()?.errorText}`);
                            }
                        };
                        page.on('requestfailed', failListener);

                        try {
                            await Promise.all([

                                page.waitForURL(/(kassa\.ai|nspk\.ru)/, {
                                    waitUntil: 'commit',
                                    timeout: 60000
                                }),

                                locator ? locator.click({ force: true }) : Promise.resolve()
                            ]);

                            console.log('Success redirect to:', page.url());

                        } catch (error) {
                            console.error('Stopped at URL:', page.url());

                            throw error;
                        } finally {
                            page.off('requestfailed', failListener);
                        }

                        break;
                    }
                    case 'sberPay': {
                        console.log('Текущий URL до действия:', page.url());


                        const failListener = (request: any) => {
                            const url = request.url();
                            if (url.includes('gate.minopay.net')) {
                                console.error(`[Network Error] ${url} | ${request.failure()?.errorText}`);
                            }
                        };
                        page.on('requestfailed', failListener);

                        try {
                            await Promise.all([

                                page.waitForURL(/(gate.minopay.net)/, {
                                    waitUntil: 'commit',
                                    timeout: 60000
                                }),

                                locator ? locator.click({ force: true }) : Promise.resolve()
                            ]);

                            console.log('Success redirect to:', page.url());

                        } catch (error) {
                            console.error('Stopped at URL:', page.url());


                            throw error;
                        } finally {
                            page.off('requestfailed', failListener);
                        }

                        break;
                    }
                    // checkout.stripe.com
                    case 'creditCard': {
                        console.log('Текущий URL до действия:', page.url());


                        const failListener = (request: any) => {
                            const url = request.url();
                            if (url.includes('checkout.stripe.com') || url.includes('minopay.net')) {
                                console.error(`[Network Error] ${url} | ${request.failure()?.errorText}`);
                            }
                        };
                        page.on('requestfailed', failListener);

                        try {
                            await Promise.all([

                                page.waitForURL(/(minopay\.net|checkout.stripe\.com)/, {
                                    waitUntil: 'commit',
                                    timeout: 60000
                                }),

                                locator ? locator.click({ force: true }) : Promise.resolve()
                            ]);

                            console.log('Success redirect to:', page.url());

                        } catch (error) {
                            console.error('Stopped at URL:', page.url());

                            throw error;
                        } finally {
                            page.off('requestfailed', failListener);
                        }

                        break;
                    }
                    case 'bitcoinEN': {
                        console.log('Текущий URL до действия:', page.url());


                        const failListener = (request: any) => {
                            const url = request.url();
                            if (url.includes('coinpayments.net')) {
                                console.error(`[Network Error] ${url} | ${request.failure()?.errorText}`);
                            }
                        };
                        page.on('requestfailed', failListener);

                        try {
                            await Promise.all([

                                page.waitForURL(/coinpayments\.net/, {
                                    waitUntil: 'commit',
                                    timeout: 60000
                                }),

                                locator ? locator.click({ force: true }) : Promise.resolve()
                            ]);

                            console.log('Success redirect to:', page.url());

                        } catch (error) {
                            console.error('Stopped at URL:', page.url());

                            throw error;
                        } finally {
                            page.off('requestfailed', failListener);
                        }

                        break;
                    }
                }
                break;
            }

            case 'setResolution': {
                const [width, height] = step.value.split('x');
                await page.setViewportSize({
                    width: parseInt(width, 10),
                    height: parseInt(height, 10)
                });
                break;
            }
            case 'openDropdown': {

                if (locator) {

                    await locator.evaluate((el, className) => {
                        el.classList.add(className);
                    }, step.value);
                }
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