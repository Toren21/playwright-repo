import { expect } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage } from "../service.ts";
import { temp } from "./constatns.ts";
import { isGeneratorFunction } from "util/types";

const baseUrl = 'https://sg.staging.kep.kg/';


test.describe("Search flow", () => {
    test.beforeEach(async ({ page }) => {

        console.log("BEFORE EACH HOOK LOGIN")
        await loginWithPage(
            page,
            process.env.BASE_URL || 'https://sg.staging.kep.kg/',
            process.env.USERNAME || 'test-agent',
            process.env.PASSWORD || 'FJ94jaahsf34',
        );
    })

    test("Search objects in history correspondence", async ({ page }) => {
        await page.goto(`${baseUrl}/correspondences_history/view`);
        await expect(page.locator('#content  h2')).toBeVisible();

        await expect(page.locator("input[name='barcode']")).toBeVisible();
        await page.locator("input[name='barcode']").fill(temp.letterBarecode);
        await page.locator("input[name='barcode']").press('Enter');
        await expect(page.locator('#correspondenceTable  td:nth-child(8) > button')).toBeVisible();
        await page.locator("#correspondenceTable  td:nth-child(8) > button").click();
        await expect(page.locator('#closeCorrespondenceView')).toBeVisible();
        await page.locator('#closeCorrespondenceView').click();


    });
    test("Search objects in history dispatch", async ({ page }) => {
        await page.goto(`${baseUrl}/dispatches_history/view`);
        await expect(page.locator('#content  h2')).toBeVisible();

        await expect(page.locator('input[name=dispatch_code]')).toBeVisible();
        await page.fill('input[name=dispatch_code]', temp.dispatchCodes.dispatchCode);
        await page.locator('input[name=dispatch_code]').press('Enter');
        await expect(page.locator('data-dispatch-code')).toBeVisible();
        await page.click('data-dispatch-code');
        await expect(page.locator('#closeDispatchView')).toBeVisible();
        await page.click('#closeDispatchView');
        await expect(page.locator('input[name=dispatch_code]')).toBeVisible();
        await page.locator('input[name=dispatch_code]').clear();

        await expect(page.locator('input[name=s9_code]')).toBeVisible();
        await page.fill('input[name=s9_code]', temp.dispatchCodes.dispatchS8);
        await page.locator('input[name=s9_code]').press('Enter');
        await expect(page.locator('data-dispatch-code')).toBeVisible();
        await page.click('data-dispatch-code');
        await expect(page.locator('#closeDispatchView')).toBeVisible();
        await page.click('#closeDispatchView');
        await expect(page.locator('input[name=s9_code]')).toBeVisible();
        await page.locator('input[name=s9_code]').clear();

        

    });




});