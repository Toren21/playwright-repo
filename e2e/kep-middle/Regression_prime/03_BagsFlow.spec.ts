import { expect } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage } from "../service.ts";
import { createBag } from "../service.ts";
import { temp } from "./constatns.ts";

const baseUrl = 'https://sg.staging.kep.kg/';


test.describe("Bags flow UX FR", () => {
    test.beforeEach(async ({ page }) => {

        console.log("BEFORE EACH HOOK LOGIN")
        await loginWithPage(
            page,
            process.env.BASE_URL || 'https://sg.staging.kep.kg/',
            process.env.USERNAME || 'test-agent',
            process.env.PASSWORD || 'FJ94jaahsf34',
        );
    })

    test("@KepRegression UX FR Bag create", async ({ page }) => {
        await allure.step("Go to ba add page", async () => {
            await page.goto(`${baseUrl}/bags`);
            await expect(page.locator('#content  h2')).toBeVisible();
            console.log(temp);
        });
        await allure.step('Create bag', async () => {
            temp.bagCode = await createBag(page, {
                "recepitCountry": "France",
                "typeMail": "UX",
            }, {
                dispatchID: temp.dispatchCodes.dispatchS8,
                letterBarecode: temp.letterBarecode

            }, baseUrl);

            console.log(temp);
        });


    });

    test("@KepRegression UX FR Bag validation errors", async ({ page }) => {
        await allure.step("Go to ba add page", async () => {
            await page.goto(`${baseUrl}/bags`);
            await expect(page.locator('#content  h2')).toBeVisible();
            console.log(temp);
        });
        await allure.step('Validation errors by submit', async () => {
            await page.locator("[href='/bags/add']").click();
            await expect(page.locator('#saveBag')).toBeVisible();

            await page.waitForTimeout(1000);
            await page.click('#saveBag');
            await expect(page.locator('div.errorMessage.hiddenArea')).toBeVisible();

        });


    });



});