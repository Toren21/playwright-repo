import { expect } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage } from "../service";
import exp from "constants";
import { temp } from "../Regression/constatns.ts";
const baseUrl = 'https://sg.staging.kep.kg/';



var letterBarecode = '';
var letterCode = '';


test.describe("@KepRegression Add correspondece UX FR", () => {
  test.beforeEach(async ({ page }) => {

    console.log("BEFORE EACH HOOK LOGIN")
    await loginWithPage(
      page,
      process.env.BASE_URL || 'https://sg.staging.kep.kg/',
      process.env.USERNAME || 'test-agent',
      process.env.PASSWORD || 'FJ94jaahsf34',
    );
  })

  test("@KepRegression UX FR Correspondence create", async ({ page }) => {
    await allure.step("Fill up correspondence", async () => {
      await page.goto(`${baseUrl}/correspondence/add`);
      await expect(page.locator('#registration')).toBeVisible();

      // Check up all input errors
      await expect(page.locator('#buttonEditCorrspondece')).toBeVisible();
      await page.click('#buttonEditCorrspondece');

      // Phone err flash message
      await expect(page.locator('div.errorMessage.hiddenArea')).toHaveCSS('display', 'block');
      await expect(page.locator('div.errorMessage.hiddenArea > div')).toBeVisible();
      await page.click('div.errorMessage.hiddenArea > div');

      // Choose country
      const countryButton = page.locator('#registration > div:nth-child(3) > div:nth-child(3) > div > div > div');
      await expect(countryButton).toBeVisible();

      await countryButton.evaluate(node => node.classList.add('open'));
      await expect(page.locator('#registration > div:nth-child(3) > div:nth-child(3) ul')).toBeVisible();


      await page.locator('#registration > div:nth-child(3) > div:nth-child(3) input').fill('France');
      await page.locator('#registration ul > li.active').click();



      const typeDropdown = page.locator('#registration > div:nth-child(5) > div.col-md-5 > div > div');
      await expect(typeDropdown).toBeVisible();
      await typeDropdown.evaluate(node => node.classList.add('open'));
      await expect(page.locator('#registration > div:nth-child(5) > div.col-md-5  ul')).toBeVisible();
      await page.click('#registration > div:nth-child(5) > div.col-md-5  ul [data-original-index="1"]');
      await page.check('[data-sys-name="Envelope"]');
      await page.check('[data-sys-name="UX"]');

      // Check up error messages after empty submit
      await expect(page.locator('label.error').nth(0)).toHaveText('Поле обязательно для заполнения');

      const sizeLetter = page.locator('td:nth-child(3) > div');
      await expect(sizeLetter).toBeVisible();
      await sizeLetter.evaluate(node => node.classList.add('open'));
      await expect(page.locator('td:nth-child(3) ul')).toBeVisible();
      await page.click('td:nth-child(3) ul [data-original-index="1"]');
      await page.fill("[name='data[correspondence_phones][][phone]']", '+33123456789');

      await page.click('#buttonEditCorrspondece');
      // Check up error messages for sender name
      await expect(page.locator('label.error').nth(0)).toHaveText('Введите данные');
      await expect(page.locator('label.error').nth(1)).toHaveText('Введите данные');
      await expect(page.locator('label.error').nth(2)).toHaveText('Введите данные');
      await expect(page.locator('label.error').nth(3)).toHaveText('Введите данные');
      await expect(page.locator('label.error').nth(4)).toHaveText('Введите данные');

      await page.fill('#SenderFName', 'Costa Rodriguez');
      await page.fill('#DestinationFName', 'Mibombo Luis');
      await page.fill('#DestinationAddress', 'Bomboclat Street 69');
      await page.fill('#DestinationCity', 'Paris');
      await page.fill('#DestinationZip', '75001');

      await page.click('#buttonEditCorrspondece');
      await expect(page.locator('div.errorMessage.hiddenArea > p')).toBeVisible();
      await expect(page.locator('div.errorMessage.hiddenArea > p')).toHaveText('Вложения обязательны для заполнения');



      await page.fill("[name='data[attachments][0][description]']", 'Important documents');
      await page.fill("[name='data[attachments][0][quantity]']", '3');
      await page.fill("[name='data[attachments][0][weight]']", '10');
      await page.fill("[name='data[attachments][0][price]']", '15');
      await page.fill("[name='data[attachments][0][tn_ved_group_code]']", '252728');

      await page.click('#buttonEditCorrspondece');
      await expect(page.locator('div.errorMessage.hiddenArea > p')).toBeVisible();
      await expect(page.locator('div.errorMessage.hiddenArea > p')).toHaveText('ERR_FIELD_WIDTH_REQUIRED');
      //await page.fill('[name="data[weight]"]', '50');
      //await page.click('#buttonEditCorrspondece');

      await page.fill('[name="data[length]"]', '7');
      await page.fill('[name="data[width]"]', '7');
      await page.fill('[name="data[height]"]', '7');
      await page.click('#buttonEditCorrspondece');

      await expect(page.locator('#correspondenceOutgoingTable')).toBeVisible();
      letterBarecode = await page.locator('tr:nth-last-child(2) > td:first-child').innerText();
      letterCode = (
        await page
          .locator('#correspondenceOutgoingTbody > tr:nth-last-child(2) > td:nth-child(6) [data-correspondence-code]')
          .getAttribute('data-correspondence-code')
      )!;
      console.log(letterCode);
      letterCode = letterCode.trim().replace(/\n/g, '');
      letterBarecode = letterBarecode.trim().replace(/\n/g, '');
      temp.letterBarecode = letterBarecode;
      temp.letterCode = letterCode;


    });

  });


  test("Search created correspondence FR UX by bare code", async ({ page }) => {
    await allure.step("Search correspondence by barcode", async () => {
      await page.goto(`${baseUrl}correspondence`);
      console.log("Searching for letter with barcode: " + temp.letterBarecode);

      await expect(page.locator("input[name='barcode']")).toBeVisible();
      await page.fill("input[name='barcode']", temp.letterBarecode);
      await page.locator("input[name='barcode']").press('Enter');
      await expect(page.locator('tr:nth-child(1) > td:nth-child(1)')).toBeVisible();
      const foundBarcode = await page.locator('tr:nth-child(1) > td:nth-child(1)').innerText();
      expect(foundBarcode.trim()).toBe(temp.letterBarecode);
      console.log("Found letter with barcode: " + foundBarcode.trim());

    });
  });

  test("Search created correspondence FR UX by country", async ({ page }) => {
    await allure.step("Search correspondence by country", async () => {
      await page.goto(`${baseUrl}correspondence`);
      console.log("Searching for letter to country: France");

      const countryFilter = page.locator('#filter-form > div > div:nth-child(2) > div');
      await expect(countryFilter).toBeVisible();
      await countryFilter.evaluate(node => node.classList.add('open'));
      await expect(page.locator('#filter-form > div > div:nth-child(2)  ul')).toBeVisible();

      await page.locator('#filter-form > div > div:nth-child(2) input').fill('France');
      await page.locator('#filter-form > div > div:nth-child(2) ul > li.active').click();

      await page.locator("input[name='barcode']").press('Enter');


      const filteredCorrespondence = await page.locator('#correspondenceOutgoingTbody > tr > td:nth-child(2)').allInnerTexts();
      for (const country of filteredCorrespondence) {
        expect(country).toBe('France');
      }
      console.log("All found letters are to France: " + filteredCorrespondence.length + " items.");
    });
  });

  test("Search created correspondence FR UX by Correspondence code", async ({ page }) => {
    await allure.step("Search correspondence by barcode", async () => {
      await page.goto(`${baseUrl}correspondence`);
      console.log("Searching for letter with barcode: " + temp.letterBarecode);

      await expect(page.locator("input[name='correspondence_code']")).toBeVisible();
      await page.fill("input[name='correspondence_code']", temp.letterCode);
      await page.locator("input[name='barcode']").press('Enter');
      await expect(page.locator('tr:nth-child(1) > td:nth-child(1)')).toBeVisible();
      const foundBarcode = await page.locator('tr:nth-child(1) > td:nth-child(1)').innerText();
      expect(foundBarcode.trim()).toBe(temp.letterBarecode);
      console.log("Found letter with barcode: " + foundBarcode.trim());

    });
  });



});




