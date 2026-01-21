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
    const body = await response.json();

    for (const field of fields) {
        const value = getByPath(body, field);
        expect(
            value,
            `Verify response to have field: "${field}"`
        ).not.toBeUndefined();
    }
}

/**
 * Возвращает тело ответа в виде объекта заданного типа
 */
export async function getResponseBody<T>(response: APIResponse): Promise<T> {
    return (await response.json()) as T;
}
export async function assertFieldValues(
    responseBody: any,
    expectedValues: Record<string, any>
) {
    for (const [path, expectedValue] of Object.entries(expectedValues)) {
        let actualValue = getByPath(responseBody, path);
        if (typeof expectedValue === 'number' && typeof actualValue === 'string') {
            actualValue = parseFloat(actualValue);
        }

        expect(
            actualValue,
            `Value mismatch at path: "${path}". Expected ${typeof expectedValue} ${expectedValue}, but got ${typeof actualValue} ${actualValue}`
        ).toEqual(expectedValue);
    }
}
/**
 * Вспомогательная функция для получения значения из объекта по строковому пути
 */
function getByPath(obj: any, path: string): any {
    return path.split('.').reduce((acc, key) => acc?.[key], obj);
}