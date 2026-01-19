import { expect } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage } from "../service";
import { temp } from "../Regression/constatns.ts";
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

      // country dropdown

      const countryButton = page.locator('#dispatch > div > div.col-md-8 > div:nth-child(2) > div > div');
      await expect(countryButton).toBeVisible();

      await countryButton.evaluate(node => node.classList.add('open'));
      await expect(page.locator('#dispatch > div > div.col-md-8 > div:nth-child(2)  ul')).toBeVisible();

      await page.locator('#dispatch > div > div.col-md-8 > div:nth-child(2)  input').fill('France');
      await page.locator('#dispatch ul > li.active').click();

      // accept center dropdown

      const acceptCenterButton = page.locator('#dispatch > div > div.col-md-8 > div:nth-child(3) > div > div');
      await expect(acceptCenterButton).toBeVisible();

      // await acceptCenterButton.evaluate(node => node.classList.add('open'));
      // await expect(page.locator('#dispatch > div > div.col-md-8 > div:nth-child(3)  ul')).toBeVisible();

      // await page.locator('#dispatch > div > div.col-md-8 > div:nth-child(3)  input').fill('ROISSY PIAC');
      // await page.locator('#dispatch ul > li.active').click();

      await page.click('#submit_dispatch');
      await expect(page.locator('#dispatchTbody > tr:nth-child(1)  [data-dispatch-code]')).toBeVisible();

    });


  });

  test("@KepCritical UX FR Correspondence create", async ({ page }) => {
    await allure.step("Go to bags add page", async () => {
      await page.goto(`${baseUrl}/correspondence/add`);
      await expect(page.locator('#registration ')).toBeVisible();


      const countryButton = page.locator('#registration > div:nth-child(3) > div:nth-child(3) > div > div > div');
      await expect(countryButton).toBeVisible();

      await countryButton.evaluate(node => node.classList.add('open'));
      await expect(page.locator('#registration > div:nth-child(3) > div:nth-child(3) ul')).toBeVisible();


      await page.locator('#registration > div:nth-child(3) > div:nth-child(3) input').fill('France');
      await page.locator('#registration ul > li.active').click();

      await page.fill('[name="data[length]"]', '7');
      await page.fill('[name="data[width]"]', '7');
      await page.fill('[name="data[height]"]', '7');

      const typeDropdown = page.locator('#registration > div:nth-child(5) > div.col-md-5 > div > div');
      await expect(typeDropdown).toBeVisible();
      await typeDropdown.evaluate(node => node.classList.add('open'));
      await expect(page.locator('#registration > div:nth-child(5) > div.col-md-5  ul')).toBeVisible();
      await page.click('#registration > div:nth-child(5) > div.col-md-5  ul [data-original-index="1"]');
      await page.fill('[name="data[weight]"]', '50');
      await page.check('[data-sys-name="Envelope"]');
      await page.check('[data-sys-name="UX"]');

      const sizeLetter = page.locator('td:nth-child(3) > div');
      await expect(sizeLetter).toBeVisible();
      await sizeLetter.evaluate(node => node.classList.add('open'));
      await expect(page.locator('td:nth-child(3) ul')).toBeVisible();
      await page.click('td:nth-child(3) ul [data-original-index="1"]');

      await page.fill('#SenderFName', 'Costa Rodriguez');
      await page.fill('#DestinationFName', 'Mibombo Luis');
      await page.fill('#DestinationAddress', 'Bomboclat Street 69');
      await page.fill('#DestinationCity', 'Paris');
      await page.fill('#DestinationZip', '75001');

      await page.fill("[name='data[correspondence_phones][][phone]']", '+33123456789');
      await page.fill("[name='data[attachments][0][description]']", 'Important documents');
      await page.fill("[name='data[attachments][0][quantity]']", '3');
      await page.fill("[name='data[attachments][0][weight]']", '10');
      await page.fill("[name='data[attachments][0][price]']", '15');
      await page.fill("[name='data[attachments][0][tn_ved_group_code]']", '252728');

      await page.click('#buttonEditCorrspondece');

     await expect(page.locator('tr:nth-child(1) > td:nth-child(1)')).toBeVisible();
     letterBarecode = await page.locator('tr:nth-child(1) > td:nth-child(1)').innerText();
     console.log("Created letter with barcode: " + letterBarecode);
    });

  });

  test("@KepCritical UX FR Bags create", async ({ page }) => {
    await allure.step("Go to bags add page", async () => {
      await page.goto(`${baseUrl}/bags`);
      await expect(page.locator('#content  h2')).toBeVisible();

      await page.locator("[href='/bags/add']").click();
      await expect(page.locator('#saveBag')).toBeVisible();

    });

  });
});

