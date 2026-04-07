import { type Page, type APIRequestContext, type APIResponse, expect } from '@playwright/test';
import { allure } from 'allure-playwright';
import exp from 'constants';
import fs from 'fs';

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




export default {
 
    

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