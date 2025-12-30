import { type Page, type APIRequestContext, type APIResponse, expect } from '@playwright/test';
import fs from 'fs';

// test-no-agent
// h978g3GFa3

// test-agent
// 834yhPGHf923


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

export default {
    loginWithPage,
addObjectToJson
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