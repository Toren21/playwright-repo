import { type Page, type APIRequestContext, type APIResponse, expect } from '@playwright/test';
import { allure } from 'allure-playwright';
import exp from 'constants';
import fs from 'fs';

// test-no-agent
// h978g3GFa3

// test-agent
// 834yhPGHf923


const AIRPORTS = ["DFW", "JFK", "LAX", "MIA", "ORD"];
const COUNTRIES = ["US", "CN", "GB", "DE", "FR"];
const HS_CODES = ["84713000", "85171300", "95030010"];


export function getRandomElement<T>(array: T[]): T {
    const randomIndex = Math.floor(Math.random() * array.length);
    return array[randomIndex];
}

export async function login(request: APIRequestContext, authData: any, endpoint: any): Promise<string> {

    const response = await request.post(endpoint, {
        data: {

            login: authData.login,
            password: authData.password
        }
    });

    expect(response.status(), 'Login failed').toBe(200);

    const body = await response.json();

    if (!body.access_token) {
        throw new Error('Access token not found in login response');
    }

    return body.access_token;
}

export interface CorrespondenceData {
    recepitCountry: string;
    corrtype: number;
    typeMail: string;
}

export interface BagData {
    recepitCountry: string;
    typeMail: string;
}
interface DispatchData {
    recepitCountry: string;
    dispatchCategory: string;
    sendClass: string;
    typeMail: string;
    receptionCenter: string;
}

export interface LoginOptions {
    loginPath?: string;
    usernameSelector?: string;
    passwordSelector?: string;
    submitSelector?: string;
    successSelector?: string;
    bodyUsernameField?: string;
    bodyPasswordField?: string;
    headers?: Record<string, string>;
}

export async function createBag(page: any, data: BagData, temp: any, baseUrl: string) {
    let bagID = '';

    await allure.step("Go to bags add page", async () => {
        await page.goto(`${baseUrl}/bags`);
        await expect(page.locator('#content h2')).toBeVisible();
        await page.locator("[href='/bags/add']").click();
        await expect(page.locator('#saveBag')).toBeVisible();
    });

    await allure.step("Select dispatch and fill bag details", async () => {
        // Выбор депеши
        const Dispatchselector = page.locator('#bagsForm  div:nth-child(1) > div.col-md-4.dividedRows.form_group > div > div');
        await expect(Dispatchselector).toBeVisible();
        await Dispatchselector.evaluate((node: { classList: { add: (arg0: string) => any; }; }) => node.classList.add('open'));
        await expect(page.locator('#bagsForm  div:nth-child(1) > div.col-md-4.dividedRows.form_group > div > div > div > ul')).toBeVisible();
        await page.fill('div:nth-child(1) > div.col-md-4.dividedRows.form_group  input', temp.dispatchCodes.dispatchS8);
        await page.locator('div:nth-child(1) > div.col-md-4.dividedRows.form_group  input').press('Enter');


        if (data.recepitCountry === 'USA') {
            const usaFormat = page.locator('#list-of-mail-formats > li:nth-child(4)');
            await expect(usaFormat).toBeVisible();
            await usaFormat.locator('label').click();
        }


        const manualToggle = page.locator('#onOffManual label.btn.btn-default.active.toggle-off');
        if (await manualToggle.isVisible()) {
            await manualToggle.click();
        }

        const toggleDiv = page.locator('#onOffManual > div > label > div');
        await toggleDiv.waitFor({ state: 'attached' });
        await expect(toggleDiv).toHaveClass(/btn-primary/);


        await page.fill('#tmp_barcode', temp.letterBarecode);
        await page.locator('#tmp_barcode').press('Enter');


        await page.fill('#bagWeight', '210');


        await page.waitForTimeout(1000);
        await page.click('#saveBag');
    });

    await allure.step("Verify and extract Bag ID", async () => {
        const lastRow = page.locator('#bagsTbody > tr:nth-last-child(1)');
        await expect(lastRow).toBeVisible();

        const bagCodeLocator = lastRow.locator('td:nth-child(2) a');
        bagID = await bagCodeLocator.getAttribute('id') || '';
    });

    return bagID;
}

export async function createCorrespondence(page: any, data: CorrespondenceData, baseUrl: string): Promise<string> {
    let letterBarcode = '';

    await allure.step("Go to correspondence add page", async () => {
        await page.goto(`${baseUrl}/correspondence/add`);
        await expect(page.locator('#registration')).toBeVisible();
    });

    await allure.step("Fill correspondence details", async () => {

        const openAndSelect = async (containerSelector: string, value: string, isSearchable = false) => {
            const container = page.locator(containerSelector);
            await container.evaluate((node: HTMLElement) => node.classList.add('open'));
            if (isSearchable) {
                await page.locator(`${containerSelector} input`).fill(value);
                await page.locator('#registration ul > li.active').click();
            }
        };

        // Выбор страны
        await openAndSelect('#registration > div:nth-child(3) > div:nth-child(3) > div > div > div', data.recepitCountry, true);

        // Габариты
        await page.fill('[name="data[length]"]', '7');
        await page.fill('[name="data[width]"]', '7');
        await page.fill('[name="data[height]"]', '7');

        // Выбор типа (Dropdown)
        const typeDropdown = page.locator('#registration > div:nth-child(5) > div.col-md-5 > div > div');
        await typeDropdown.evaluate((node: HTMLElement) => node.classList.add('open'));
        await page.click(`#registration > div:nth-child(5) > div.col-md-5 ul [data-original-index="${data.corrtype}"]`);


        if ([1, 2].includes(data.corrtype)) {
            await page.locator('input[type="checkbox"]').nth(1).check();


            const sizeLetter = page.locator('td:nth-child(3) > div');
            await sizeLetter.evaluate((node: HTMLElement) => node.classList.add('open'));
            await page.click('td:nth-child(3) ul [data-original-index="1"]');

            // Логика в зависимости от typeMail (UX, UR, UN)
            switch (data.typeMail) {
                case 'UX':
                    await page.locator('input[type="checkbox"]').nth(4).check();
                    break;
                case 'UR':
                    await page.locator('input[type="checkbox"]').nth(2).check();
                    await page.locator('input[type="checkbox"]').nth(3).check();
                    break;
                case 'UN':
                    // Ничего не отмечаем для UN
                    break;
                default:
                    throw new Error(`Unknown type mail ${data.typeMail}`);
            }
        }

        // Данные получателя и отправителя
        await page.fill('#Weight', '50');
        await page.fill('#SenderFName', 'Costa Rodriguez');
        await page.fill('#DestinationFName', 'Mibombo Luis');
        await page.fill('#DestinationAddress', 'Bomboclat Street 69');
        await page.fill('#DestinationCity', `${data.recepitCountry} City`);
        await page.fill('#DestinationZip', '75001');

        // Телефоны и вложения
        await page.fill("[name='data[correspondence_phones][][phone]']", '+33123456789');
        await page.fill("[name='data[attachments][0][description]']", 'Important documents');
        await page.fill("[name='data[attachments][0][quantity]']", '3');
        await page.fill("[name='data[attachments][0][weight]']", '10');
        await page.fill("[name='data[attachments][0][price]']", '15');
        await page.fill("[name='data[attachments][0][tn_ved_group_code]']", '252728');

        // Клик по кнопке создания
        await page.click('#buttonEditCorrspondece');
    });

    await allure.step("Extract barcode", async () => {
        await expect(page.locator('#correspondenceOutgoingTable')).toBeVisible();
        const rawBarcode = await page.locator('tr:nth-last-child(2) > td:first-child').innerText();
        letterBarcode = rawBarcode.trim().replace(/\n/g, '');
    });

    return letterBarcode;
}

export async function createDispatch(page: any, data: any, baseUrl: string): Promise<any> {
    let dispatchCodes = {};

    await allure.step("Go to dispatches add page", async () => {
        await page.goto(`${baseUrl}/dispatches`);
        await expect(page.locator('#content h2')).toBeVisible();
    });

    const rows = page.locator('[data-dispatch-code]');



    const beforeCodes: string[] = await rows.evaluateAll((elements: HTMLElement[]) =>
        elements
            .map(el => el.getAttribute('data-dispatch-code'))
            .filter((code): code is string => Boolean(code))
    );

    await allure.step('Fill dispatch form', async () => {
        await page.click('#addDispatch');


        const openAndSelect = async (selector: string, value: string, isSearchable = false) => {
            const dropdown = page.locator(selector);
            await dropdown.evaluate((node: HTMLElement) => node.classList.add('open'));

            if (isSearchable) {
                await dropdown.locator('input').fill(value);
                await page.locator('#dispatch ul > li.active', { hasText: new RegExp(value) }).click();
            } else {
                await page.locator(`${selector} ul li small`, { hasText: value }).click();
            }
        };


        await openAndSelect('#dispatch > div > div.col-md-8 > div:nth-child(2) > div > div', data.recepitCountry, true);
        await openAndSelect('#dispatch > div > div.col-md-4 > div > div:nth-child(3) > div', data.dispatchCategory);
        await openAndSelect('#dispatch div.col-md-4 > div > div:nth-child(4) > div', data.sendClass);
        await openAndSelect('#dispatch div:nth-child(5) > div', data.typeMail);
        await openAndSelect('#dispatch > div > div.col-md-8 > div:nth-child(3) > div > div', data.receptionCenter, true);

        await page.locator('div.col-md-12.dividedRows.inp_form > div > div').evaluate((node: HTMLElement) => node.classList.add('open'));
        await page.click('#dispatch div.col-md-12.dividedRows.inp_form ul > li > a');
        await page.click('#submit_dispatch');
    });

    await allure.step('Verify and get new ID', async () => {
        await page.reload();
        await expect(page.locator('#dispatchTbody > tr:nth-child(1)  [data-dispatch-code]')).toBeVisible();


        const newCodes = await rows.evaluateAll((elements: any[]) =>
            elements
                .map(el => el.getAttribute('data-dispatch-code'))
                .filter((code): code is string => Boolean(code))
        );

        const newCode = newCodes.find((code: string) => !beforeCodes.includes(code));

        if (newCode) {
            await page
                .locator(`a[data-dispatch-code="${newCode}"]`)
                .click();
        }

        console.log("New dispatch codes: ", newCodes);

        const rawCode = await page.locator('div.col-md-4.dividedRows.inp_form > div.form-group.text-bold > p').innerText();

        dispatchCodes = {
            dispatchS8: rawCode.replace(/\s+/g, '').trim(),
            dispatchCode: newCode,

        }
    });

    return dispatchCodes;
}

export async function addObjectToJson(filePath: string, newObject: object) {
    console.log('Adding object to JSON file:', filePath);

    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify([newObject], null, 2), 'utf-8');
        return;
    }

    const fileContent = fs.readFileSync(filePath, 'utf-8');

    let data: any[];

    try {
        data = JSON.parse(fileContent);

        if (!Array.isArray(data)) {
            throw new Error('JSON файл не является массивом');
        }
    } catch (e) {
        throw new Error('Ошибка чтения JSON: ' + e);
    }
    data.push(newObject);

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export async function loginWithPage(
    page: Page,
    baseUrl: string,
    username: string,
    password: string,
    opts: LoginOptions = {}
): Promise<void> {
    const {
        loginPath = '/login',
        usernameSelector = '#login',
        passwordSelector = '#password',
        submitSelector = '',
        successSelector,
    } = opts;

    await page.goto(new URL(loginPath, baseUrl).toString());
    await page.fill(usernameSelector, username);
    await page.fill(passwordSelector, password);
    await page.click('#lgn > div:nth-child(3) > input');
    await expect(page.locator('img')).toBeVisible();
}

export async function loginWithApi(
    request: APIRequestContext,
    baseUrl: string,
    username: string,
    password: string,
    opts: LoginOptions = {}
): Promise<any> {
    const {
        loginPath = '/api/login',
        bodyUsernameField = 'username',
        bodyPasswordField = 'password',
        headers = { 'Content-Type': 'application/json' },
    } = opts;

    const res: APIResponse = await request.post(new URL(loginPath, baseUrl).toString(), {
        headers,
        data: {
            [bodyUsernameField]: username,
            [bodyPasswordField]: password,
        },
    });

    if (res.status() >= 400) {
        const text = await res.text();
        throw new Error(`Login API failed (${res.status()}): ${text}`);
    }

    return await res.json();
}

export async function bagsPack(page: Page, baseUrl: string) {
    await allure.step("Go to bags page", async () => {

        await page.goto(`${baseUrl}/bags`);
        await expect(page.locator('#content  h2')).toBeVisible();


    });

    await allure.step("Close all opened bags", async () => {
        const editButtons = page.locator('#bagsTbody a > span');
        const count = await editButtons.count();
        expect(count).toBeGreaterThan(0);

        for (let i = 0; i < count; i++) {
            const button = editButtons.nth(i);
            await expect(button).toBeVisible();
            await button.click();

            await expect(page.locator('#bagsForm div:nth-child(1) > div.col-md-4.dividedRows.form_group button')).toHaveClass('btn dropdown-toggle disabled btn-default');

            await expect(page.locator('#bagsForm  div:nth-child(1) > div:nth-child(2) > div > label')).toBeVisible();
            await page.click('#bagsForm  div:nth-child(1) > div:nth-child(2) > div > label');
            const toggleDiv = page.locator('#bagsForm div:nth-child(1) > div:nth-child(2) label > div');
            await toggleDiv.waitFor({ state: 'attached' });
            await expect(toggleDiv).toHaveClass(/btn-primary/);


            await page.click('#saveBag');
        }

        await expect(page.locator('#bagsTbody')).toBeVisible();

        const closeButtons = page.locator('#bagsTbody button');

        while (await closeButtons.count() > 0) {
            const button = closeButtons.first();

            await expect(button).toBeVisible();
            await button.click();

            await expect(page.locator('#btnConfirm')).toBeVisible();
            await page.click('#btnConfirm');


            await expect(button).toBeHidden();
        }
    });
}

export async function dispatchesPack(page: Page, baseUrl: string) {

    await allure.step("Close dispatches", async () => {
        await page.goto(`${baseUrl}dispatches`);
        await expect(page.locator('#content  h2')).toBeVisible();
        await expect(page.locator('#content > div > div > div > ul > li:nth-child(1) > a')).toBeVisible();

        const closeButtons = page.locator('#dispatchTbody button');

        while (await closeButtons.count() > 0) {
            await expect(page.locator('#content > div > div > div > ul > li:nth-child(1) > a')).toBeVisible();
            //await page.click('#content > div > div > div > ul > li:nth-child(1) > a');
            const button = closeButtons.first();

            await expect(button).toBeVisible();
            await button.click();

            await expect(page.locator('#btnConfirm')).toBeVisible();
            await page.click('#btnConfirm');
            await page.click('#btnConfirm');
            await expect(page.locator('#flashMessage')).toBeVisible();
            console.log(closeButtons.count());

            await page.click('#content > div > div > div > ul > li:nth-child(1) > a');

        }


        // check dispatch documents
        //   await expect(page.locator('#content > div > div > div > ul > li:nth-child(2) > a')).toBeVisible();
        //   await page.click('#content > div > div > div > ul > li:nth-child(2) > a');

        //   const docOpenButtons = page.locator('#dispatchPackedTbody  div:nth-child(2) > input');

        //   let i = 0;
        //   while (i < await docOpenButtons.count()) {
        //     const button = docOpenButtons.nth(i++);

        //     await expect(button).toBeVisible();
        //     await button.click();
        //     await expect(page.locator('a[data-document]').first()).toBeVisible();

        //     const pdfNodes = await page
        //       .locator('a[data-document]')
        //       .elementHandles();

        //     console.log('PDF count:', pdfNodes.length);

        //     for (const pdfNode of pdfNodes) {
        //       const [newPage] = await Promise.all([
        //         page.context().waitForEvent('page'),
        //         pdfNode.click(),
        //       ]);

        //       await newPage.waitForLoadState('load');
        //       console.log('New page opened:', newPage.url());

        //       await newPage.close();
        //     }


        //     await expect(page.locator('#closeModal')).toBeVisible();
        //     await page.click('#closeModal');
        //   }

    });
}




export default {
    loginWithPage,
    addObjectToJson,

};


// {
//     "type-of-mail": [
//         "UX",
//         "UR",
//         "UR"
//     ],
//     "username": "test-agent",
//     "password": "FJ94jaahsf34",
//     "base-url": "https://sg.staging.kep.kg/",
//     "recepit-country": "France",
//     "dispatch-category": [
//         "A",
//         "B",
//         "C",
//         "D"
//     ],
//     "reception-center": "ROISSY CDG"
// }