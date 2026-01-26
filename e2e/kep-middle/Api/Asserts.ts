import { expect, APIResponse } from '@playwright/test';
import { promises as fs } from 'fs';

/**
 * Читает JSON файл и возвращает типизированный объект
 */
export async function readJsonFile<T = any>(filePath: string): Promise<T> {
    try {
        const content = await fs.readFile(filePath, 'utf-8');
        return JSON.parse(content) as T;
    } catch (error) {
        throw new Error(
            `Ошибка чтения JSON файла по пути: ${filePath}\n${error}`
        );
    }
}

/**
 * Проверяет статус ответа
 */
export async function assertStatus(
    response: APIResponse,
    expectedStatus: number
) {
    expect(
        response.status(),
        `Expected status ${expectedStatus}, received ${response.status()}`
    ).toBe(expectedStatus);
}

/**
 * Проверяет наличие полей в теле ответа (поддерживает вложенность через точку: 'user.id')
 */
export async function assertHasFields(
    response: APIResponse,
    fields: string[]
) {
    const text = await response.text();
    if (!text || text.trim().length === 0) {
        throw new Error(`Cannot check fields ${fields.join(', ')} because the response body is empty.`);
    }

    const body = JSON.parse(text);

    for (const field of fields) {
        const value = getByPath(body, field);
        expect(
            value,
            `Verify response to have field: "${field}"`
        ).not.toBeUndefined();
    }
}


export async function getResponseBody<T>(response: APIResponse): Promise<T> {
    return (await response.json()) as T;
}
export async function assertFieldValues(
    response: APIResponse | any,
    expectedValues: Record<string, any>
) {

    const body = typeof response.json === 'function'
        ? await response.json()
        : response;

    for (const [path, expectedValue] of Object.entries(expectedValues)) {
        let actualValue = getByPath(body, path);
        if (typeof expectedValue === 'number' && typeof actualValue === 'string') {
            const parsed = parseFloat(actualValue);
            if (!isNaN(parsed)) actualValue = parsed;
        }

        const errorMessage = `
            Value mismatch at path: "${path}"
            Expected: [${typeof expectedValue}] ${expectedValue}
            Actual:   [${typeof actualValue}] ${actualValue}
        `;

        expect(actualValue, errorMessage).toEqual(expectedValue);
    }
}


function getByPath(obj: any, path: string) {
    return path.split(/[.[\]]+/).filter(Boolean).reduce((prev, curr) => {
        return prev ? prev[curr] : undefined;
    }, obj);
}