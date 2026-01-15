import { expect } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage } from "../service";
import exp from "constants";

const baseUrl = 'https://sg.staging.kep.kg/';
var letterBarecode = '';

test.describe("Critical Path UX FR", () => {
    test.beforeEach(async ({ page }) => {

        console.log("BEFORE EACH HOOK LOGIN")
        await loginWithPage(
            page,
            process.env.BASE_URL || 'https://sg.staging.kep.kg/',
            process.env.USERNAME || 'test-agent',
            process.env.PASSWORD || 'FJ94jaahsf34',
        );
    })

    test("@KepCritical UX FR Dispatches create", async ({ page }) => {
        await allure.step("Go to dispatches add page", async () => {
            await page.goto(`${baseUrl}/dispatches`);
            await expect(page.locator('#content  h2')).toBeVisible();

        });
        await allure.step('Create dispatch', async () => {
            await page.click('#addDispatch');
            await expect(page.locator('#submit_dispatch')).toBeVisible();
            await page.click('#submit_dispatch');
            

        });


    });
});