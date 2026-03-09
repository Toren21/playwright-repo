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


export function getByPath(obj: any, path: string) {
    return path.split('.').reduce((acc, part) => {
        if (acc && typeof acc === 'object') {
            return acc[part];
        }
        return undefined;
    }, obj);
}


export function assertHasFields(body: any, fields: string[], testName: string = '', testCategory: string = '') {
    for (const field of fields) {
        const value = getByPath(body, field);
        
     
     
        expect(value, `${testCategory ? `${testCategory}: ` : ''}${testName ? `[${testName}] ` : ''}Field "${field}" is missing in the response`).not.toBeUndefined();
        
       
        expect(value, `${testCategory ? `${testCategory}: ` : ''}${testName ? `[${testName}] ` : ''}Field "${field}" is null`).not.toBeNull();
    }
}


export function assertFieldValues(body: any, expectedValues: Record<string, any>) {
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

export async function assertStatus(response: any, expectedStatus: number, testName: string = '', testCategory: string = '') {
    const status = typeof response.status === 'function' ? response.status() : response.status;
    expect(
        status,
        `${testCategory ? `${testCategory}: ` : ''}${testName ? `[${testName}] ` : ''}Expected status ${expectedStatus}, received ${status}`
    ).toBe(expectedStatus);
}