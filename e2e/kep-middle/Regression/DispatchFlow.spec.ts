import { expect } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage } from "../service";
import { createDispatch } from "../service";
import { temp } from "../Regression/constatns.ts";

const baseUrl = 'https://sg.staging.kep.kg/';


test.describe("Dispatch flow UX FR", () => {
    test.beforeEach(async ({ page }) => {

        console.log("BEFORE EACH HOOK LOGIN")
        await loginWithPage(
            page,
            process.env.BASE_URL || 'https://sg.staging.kep.kg/',
            process.env.USERNAME || 'test-agent',
            process.env.PASSWORD || 'FJ94jaahsf34',
        );
    })

    test("@KepRegression UX FR Dispatches create", async ({ page }) => {
        await allure.step("Go to dispatches add page", async () => {
            await page.goto(`${baseUrl}/dispatches`);
            await expect(page.locator('#content  h2')).toBeVisible();
            console.log(temp);
        });
        await allure.step('Create dispatch', async () => {

            temp.dispatchCodes = await createDispatch(page, {
                "recepitCountry": "France",
                "receptionCenter": "ROISSY CDG",
                "dispatchCategory": "B",
                "typeMail": "UX",
                "sendClass": "U",
            }, baseUrl);


            await expect(page.locator(`#${temp.dispatchCodes.dispatchCode}.edit`)).toBeVisible();
            await page.locator(`#${temp.dispatchCodes.dispatchCode}.edit`).click();
            await expect(page.locator('#dispatch > input[type=hidden]')).toHaveValue(temp.dispatchCodes.dispatchCode);

            await expect(page.locator('#dispatchPopup div.close')).toBeVisible();
            await page.locator('#dispatchPopup div.close').click();

            await expect(page.locator(`#${temp.dispatchCodes.dispatchCode}.delete`)).toBeVisible();
            await page.locator(`#${temp.dispatchCodes.dispatchCode}.delete`).click();
            await expect(page.locator('#confirmPopup')).toBeVisible();
            await page.locator('#confirmPopup div.btn-close').click();


            console.log('Dispatch created with codes:', temp.dispatchCodes);
        });


    });

});