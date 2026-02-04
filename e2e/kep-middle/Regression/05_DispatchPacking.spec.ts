import { expect } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage } from "../service.ts";
import { createBag } from "../service.ts";
import { temp } from "./constatns.ts";



test.describe("Dispatch pack UX FR", () => {
    test.beforeEach(async ({ page }) => {

        console.log("BEFORE EACH HOOK LOGIN")
        await loginWithPage(
            page,
            process.env.BASE_URL || 'https://sg.staging.kep.kg/',
            process.env.USERNAME || 'test-agent',
            process.env.PASSWORD || 'FJ94jaahsf34',
        );
    })

    test("@KepRegression UX FR Dispatch packing", async ({ page }) => {
        await allure.step("Go to bag page", async () => {
            await page.goto(`${temp.baseUrl}/dispatches`);
            await expect(page.locator('#content  h2')).toBeVisible();
        });
       
           await expect(page.locator("button[title='Закрыть']")).toBeVisible();
        await page.locator("button[title='Закрыть']").click();
        await expect(page.locator('#btnConfirm')).toBeVisible();
        await page.locator('#btnConfirm').click();

    });
     
 



});