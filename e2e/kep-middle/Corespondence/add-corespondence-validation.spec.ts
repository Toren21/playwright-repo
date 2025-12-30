import {  expect } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage } from "../service";

test.describe("Corespondence labels validation", () => {
    test.beforeEach(async ({page}) => {
        console.log("BEFORE EACH HOOK LOGIN")
        await loginWithPage(
          page,
          process.env.BASE_URL || 'https://middle.staging.kep.kg',
          process.env.USERNAME || 'test-agent',
          process.env.PASSWORD || '834yhPGHf923',
      );
    })

    test("@KepRegression Countries dropdown", async ({ page }) => {
      await allure.step("Go to correspondence add page", async () => {
             await page.goto('https://middle.staging.kep.kg/correspondence/add');
         });

      });    
    });