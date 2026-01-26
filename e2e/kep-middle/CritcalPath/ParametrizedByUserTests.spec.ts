import { expect, Locator, Page } from "@playwright/test";
import { allure } from "allure-playwright";
import { test } from "@playwright/test";
import { loginWithPage, addObjectToJson } from "../service";
import fs from 'fs';
import path from 'path';


const baseUrl = 'https://sg.staging.kep.kg/';
var letterBarecode = '';
var Dispatchcode = '';
var Bagcode = '';
const filePath = path.resolve(__dirname, '../created.json');

var temp = {

  user: '',
  mailType: '',
  dispatchID: '',
  bagID: '',
  letterBarecode: ''
}

const testdata = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../CritcalPath/data.json'),
    'utf8'
  )
);

const ROW_SELECTOR = '#dispatchTbody [data-dispatch-code]';
var beforeCodes: string[];
var rows: Locator;
testdata.forEach((el: {
  dispatchCategory: string | RegExp | undefined;

  password: string;
  username: string;
  baseUrl: string; testData: any[];
}) => {
  el.testData.forEach((ell) => {
    test.describe(`Critical Path ${el.username} ${ell.typeMail} ${ell.recepitCountry} `, () => {





      test.beforeEach(async ({ page }) => {

        console.log("BEFORE EACH HOOK LOGIN")
        await loginWithPage(
          page,
          process.env.BASE_URL || el.baseUrl,
          process.env.USERNAME || el.username,
          process.env.PASSWORD || el.password,
        );
      })

      test(`@KepCritical ${ell.typeMail} ${ell.recepitCountry} Dispatches create`, async ({ page }) => {
        await allure.step("Go to dispatches add page", async () => {
          await page.goto(`${baseUrl}/dispatches`);
          await expect(page.locator('#content  h2')).toBeVisible();

          rows = page.locator(ROW_SELECTOR);

          beforeCodes = await rows.evaluateAll(elements =>
            elements
              .map(el => el.getAttribute('data-dispatch-code'))
              .filter((code): code is string => Boolean(code))
          );
          console.log("Existing dispatch codes: ", beforeCodes);



        });


        await allure.step('Create dispatch', async () => {
          await page.click('#addDispatch');

          // country dropdown

          const countryButton = page.locator('#dispatch > div > div.col-md-8 > div:nth-child(2) > div > div');
          await expect(countryButton).toBeVisible();

          await countryButton.evaluate(node => node.classList.add('open'));
          await expect(page.locator('#dispatch > div > div.col-md-8 > div:nth-child(2)  ul')).toBeVisible();

          await page.locator('#dispatch > div > div.col-md-8 > div:nth-child(2)  input').fill(ell.recepitCountry);
          await page.locator('#dispatch ul > li.active').click();

          // Mail category dropdown
          const categoryButton = page.locator('#dispatch > div > div.col-md-4 > div > div:nth-child(3)  > div');
          await categoryButton.evaluate(node => node.classList.add('open'));
          await expect(page.locator('#dispatch > div > div.col-md-4 > div > div:nth-child(3)  ul')).toBeVisible();

          await
            page.locator('#dispatch > div > div.col-md-4 > div > div:nth-child(3) > div > div > ul > li small', { hasText: ell.dispatchCategory }
            ).click();

          // Send class dropdown 
          const sendClassDropdown = page.locator('#dispatch div.col-md-4 > div > div:nth-child(4) > div');
          await expect(sendClassDropdown).toBeVisible();
          await sendClassDropdown.evaluate(node => node.classList.add('open'));
          await expect(page.locator('#dispatch div.col-md-4 > div > div:nth-child(4)  ul')).toBeVisible();

          await
            page.locator('#dispatch div:nth-child(4) ul  small', { hasText: ell.sendClass }
            ).click();

          // Subclass send dropdown
          const sendSubclassDropdown = page.locator('#dispatch div:nth-child(5) > div');
          await expect(sendSubclassDropdown).toBeVisible();
          await sendSubclassDropdown.evaluate(node => node.classList.add('open'));
          await expect(page.locator('#dispatch div:nth-child(5)  ul')).toBeVisible();

          await
            page.locator('#dispatch div:nth-child(5) ul small', { hasText: ell.typeMail }
            ).click();
          // Accept center dropdown

          const acceptCenterButton = page.locator('#dispatch > div > div.col-md-8 > div:nth-child(3) > div > div');
          await expect(acceptCenterButton).toBeVisible();
          await acceptCenterButton.evaluate(node => node.classList.add('open'));

          await expect(page.locator('#dispatch > div > div.col-md-8 > div:nth-child(3)  ul')).toBeVisible();
          await page.locator('#dispatch > div > div.col-md-8 > div:nth-child(3) input').fill(ell.receptionCenter);

          await expect(page.locator('#dispatch ul > li.active', { hasText: new RegExp(ell.receptionCenter) })).toBeVisible();
          await page.locator('#dispatch ul > li.active', { hasText: new RegExp(ell.receptionCenter) }).click();



          const lositicDropdown = page.locator('div.col-md-12.dividedRows.inp_form > div > div');
          await expect(lositicDropdown).toBeVisible();
          await lositicDropdown.evaluate(node => node.classList.add('open'));
          await page.click('#dispatch div.col-md-12.dividedRows.inp_form ul > li > a');
          await page.click('#submit_dispatch');


          await page.reload();
          await expect(page.locator('#dispatchTbody > tr:nth-child(1)  [data-dispatch-code]')).toBeVisible();


          const newCodes = await rows.evaluateAll(elements =>
            elements
              .map(el => el.getAttribute('data-dispatch-code'))
              .filter((code): code is string => Boolean(code))
          );

          const newCode = newCodes.find(code => !beforeCodes.includes(code));

          if (newCode) {
            await page
              .locator(`a[data-dispatch-code="${newCode}"]`)
              .click();
          }

          console.log("New dispatch codes: ", newCodes);
          // await page.reload();
          // await page.waitForTimeout(2000);
          //await expect(page.locator('#dispatchTbody > tr:nth-child(1)  [data-dispatch-code]')).toBeVisible();
          //await page.click('#dispatchTbody > tr:nth-child(1)  [data-dispatch-code]');


          Dispatchcode = await page.locator('div.col-md-4.dividedRows.inp_form > div.form-group.text-bold > p').innerText();
          Dispatchcode = Dispatchcode.replace(/\s+/g, '').trim();
          temp.dispatchID = Dispatchcode;
          console.log("Created dispatch code: ", temp);

        });


      });
      test(`@KepCritical ${ell.typeMail} ${ell.recepitCountry} Correspondence create`, async ({ page }) => {
        await allure.step("Go to bags add page", async () => {
          await page.goto(`${baseUrl}/correspondence/add`);
          await expect(page.locator('#registration ')).toBeVisible();


          const countryButton = page.locator('#registration > div:nth-child(3) > div:nth-child(3) > div > div > div');
          await expect(countryButton).toBeVisible();

          await countryButton.evaluate(node => node.classList.add('open'));
          await expect(page.locator('#registration > div:nth-child(3) > div:nth-child(3) ul')).toBeVisible();


          await page.locator('#registration > div:nth-child(3) > div:nth-child(3) input').fill(ell.recepitCountry);
          await page.locator('#registration ul > li.active').click();

          await page.fill('[name="data[length]"]', '7');
          await page.fill('[name="data[width]"]', '7');
          await page.fill('[name="data[height]"]', '7');

          const typeDropdown = page.locator('#registration > div:nth-child(5) > div.col-md-5 > div > div');
          await expect(typeDropdown).toBeVisible();
          await typeDropdown.evaluate(node => node.classList.add('open'));
          await expect(page.locator('#registration > div:nth-child(5) > div.col-md-5  ul')).toBeVisible();



          if ([1, 2].includes(ell.corrtype)) {
            await page.click(`#registration > div:nth-child(5) > div.col-md-5  ul [data-original-index="${ell.corrtype}"]`);

            await page.locator('input[type="checkbox"]').nth(1).check();

            // select size of sending
            const sizeLetter = page.locator('td:nth-child(3) > div');
            await expect(sizeLetter).toBeVisible();
            await sizeLetter.evaluate(node => node.classList.add('open'));
            await expect(page.locator('td:nth-child(3) ul')).toBeVisible();
            await page.click('td:nth-child(3) ul [data-original-index="1"]');

            switch (ell.typeMail) {
              case 'UX': { await page.locator('input[type="checkbox"]').nth(4).check(); break; }
              case 'UR': {
                await page.locator('input[type="checkbox"]').nth(2).check();
                await page.locator('input[type="checkbox"]').nth(3).check();
                break;
              }
              case 'UN': { break; }
              default: {
                throw new Error(`Unknown type mail ${ell.typeMail}`);
              }
            }
          }





          await page.fill('#Weight', '50');
          await page.fill('#SenderFName', 'Costa Rodriguez');
          await page.fill('#DestinationFName', 'Mibombo Luis');
          await page.fill('#DestinationAddress', 'Bomboclat Street 69');
          await page.fill('#DestinationCity', `${ell.recepitCountry} City`);
          await page.fill('#DestinationZip', '75001');

          await page.fill("[name='data[correspondence_phones][][phone]']", '+33123456789');
          await page.fill("[name='data[attachments][0][description]']", 'Important documents');
          await page.fill("[name='data[attachments][0][quantity]']", '3');
          await page.fill("[name='data[attachments][0][weight]']", '10');
          await page.fill("[name='data[attachments][0][price]']", '15');
          await page.fill("[name='data[attachments][0][tn_ved_group_code]']", '252728');

          await page.click('#buttonEditCorrspondece');

          await expect(page.locator('#correspondenceOutgoingTable')).toBeVisible();
          letterBarecode = await page.locator('tr:nth-last-child(2) > td:first-child').innerText();
          letterBarecode = letterBarecode.trim().replace(/\n/g, '');
          temp.letterBarecode = letterBarecode;
          console.log(temp);
        });

      });
      test(`@KepCritical ${ell.typeMail} ${ell.recepitCountry} Bags create`, async ({ page }) => {
        await allure.step("Go to bags add page", async () => {
          await page.goto(`${baseUrl}/bags`);
          await expect(page.locator('#content  h2')).toBeVisible();

          await page.locator("[href='/bags/add']").click();
          await expect(page.locator('#saveBag')).toBeVisible();


          // select size of sending
          const Dispatchselector = page.locator('#bagsForm  div:nth-child(1) > div.col-md-4.dividedRows.form_group > div > div');
          await expect(Dispatchselector).toBeVisible();
          await Dispatchselector.evaluate(node => node.classList.add('open'));
          await expect(page.locator('#bagsForm  div:nth-child(1) > div.col-md-4.dividedRows.form_group > div > div > div > ul')).toBeVisible();

          // select dispatch
          await page.fill('div:nth-child(1) > div.col-md-4.dividedRows.form_group  input', temp.dispatchID);
          // await expect(page.locator('#bagsForm  div:nth-child(1) > div.col-md-4.dividedRows.form_group li:nth-child(2)')).toBeVisible();
          // await page.click('#bagsForm  div:nth-child(1) > div.col-md-4.dividedRows.form_group li:nth-child(2)');
          await page.locator('div:nth-child(1) > div.col-md-4.dividedRows.form_group  input').press('Enter');



          if (ell.recepitCountry == 'USA') {
            await expect(page.locator('#list-of-mail-formats > li:nth-child(4)')).toBeVisible();
            await page.click('#list-of-mail-formats > li:nth-child(4) label');
          }

          await page.click('#onOffManual  label.btn.btn-default.active.toggle-off');

          const toggleDiv = page.locator('#onOffManual > div > label > div');


          await toggleDiv.waitFor({ state: 'attached' });
          await expect(toggleDiv).toHaveClass(/btn-primary/);


          await page.fill('#tmp_barcode', temp.letterBarecode);
          await page.locator('#tmp_barcode').press('Enter');
          await page.fill('#bagWeight', '50');

          await page.waitForTimeout(1000);
          await page.click('#saveBag');
          await expect(page.locator('#bagsTbody > tr:nth-last-child(1)')).toBeVisible();
          const BagcodeLocator = page.locator('#bagsTbody > tr:nth-last-child(1) > td:nth-child(2) a');
          const Bagcode = await BagcodeLocator.getAttribute('id');


          temp.user = el.username;
          temp.mailType = ell.typeMail;
          temp.bagID = Bagcode || '';

          console.log(temp);
          //await addObjectToJson(filePath, temp);
        });

      });


    });
  });

  test("@KepCritical Close all Bags", async ({ page }) => {
    await loginWithPage(
      page,
      process.env.BASE_URL || el.baseUrl,
      process.env.USERNAME || el.username,
      process.env.PASSWORD || el.password,
    );

    await allure.step("Go to bags page", async () => {

      await page.goto(`${baseUrl}/bags`);
      await expect(page.locator('#content  h2')).toBeVisible();


    });

    await allure.step("Close all opened bags", async () => {
      const editButtons = page.locator('#bagsTbody a > span');
      const count = await editButtons.count();
      expect(count).toBeGreaterThan(0);

      for (let i = 0; i < count; i++) {
        const button = editButtons.nth(i);
        await expect(button).toBeVisible();
        await button.click();

        await expect(page.locator('#bagsForm div:nth-child(1) > div.col-md-4.dividedRows.form_group button')).toHaveClass('btn dropdown-toggle disabled btn-default');

        await expect(page.locator('#bagsForm  div:nth-child(1) > div:nth-child(2) > div > label')).toBeVisible();
        await page.click('#bagsForm  div:nth-child(1) > div:nth-child(2) > div > label');
        const toggleDiv = page.locator('#bagsForm div:nth-child(1) > div:nth-child(2) label > div');
        await toggleDiv.waitFor({ state: 'attached' });
        await expect(toggleDiv).toHaveClass(/btn-primary/);


        await page.click('#saveBag');
      }

      await expect(page.locator('#bagsTbody')).toBeVisible();

      const closeButtons = page.locator('#bagsTbody button');

      while (await closeButtons.count() > 0) {
        const button = closeButtons.first();

        await expect(button).toBeVisible();
        await button.click();

        await expect(page.locator('#btnConfirm')).toBeVisible();
        await page.click('#btnConfirm');


        await expect(button).toBeHidden();
      }




    });

  });

  test("@KepCritical Close all Dispatches", async ({ browser }) => {
    const context = await browser.newContext();
    await context.addCookies([
      {
        name: "selenium",
        value: "1",
        url: baseUrl
      }
    ]);
    const page = await context.newPage();

    await loginWithPage(
      page,
      process.env.BASE_URL || el.baseUrl,
      process.env.USERNAME || el.username,
      process.env.PASSWORD || el.password,
    );

    await allure.step("Close dispatches", async () => {
      await page.goto(`${baseUrl}dispatches`);
      await expect(page.locator('#content  h2')).toBeVisible();
      await expect(page.locator('#content > div > div > div > ul > li:nth-child(1) > a')).toBeVisible();

      const closeButtons = page.locator('#dispatchTbody button');

      while (await closeButtons.count() > 0) {
        await expect(page.locator('#content > div > div > div > ul > li:nth-child(1) > a')).toBeVisible();
        //await page.click('#content > div > div > div > ul > li:nth-child(1) > a');
        const button = closeButtons.first();

        await expect(button).toBeVisible();
        await button.click();

        await expect(page.locator('#btnConfirm')).toBeVisible();
        await page.click('#btnConfirm');

        await expect(page.locator('#flashMessage')).toBeVisible();
        console.log(closeButtons.count());

        await page.click('#content > div > div > div > ul > li:nth-child(1) > a');

      }


      // check dispatch documents
      await expect(page.locator('#content > div > div > div > ul > li:nth-child(2) > a')).toBeVisible();
      await page.click('#content > div > div > div > ul > li:nth-child(2) > a');

      const docOpenButtons = page.locator('#dispatchPackedTbody  div:nth-child(2) > input');

      let i = 0;
      while (i < await docOpenButtons.count()) {
        const button = docOpenButtons.nth(i++);

        await expect(button).toBeVisible();
        await button.click();
        await expect(page.locator('a[data-document]').first()).toBeVisible();

        const pdfNodes = await page
          .locator('a[data-document]')
          .elementHandles();

        console.log('PDF count:', pdfNodes.length);

        for (const pdfNode of pdfNodes) {
          const [newPage] = await Promise.all([
            page.context().waitForEvent('page'),
            pdfNode.click(),
          ]);

          await newPage.waitForLoadState('load');
          console.log('New page opened:', newPage.url());

          await newPage.close();
        }


        await expect(page.locator('#closeModal')).toBeVisible();
        await page.click('#closeModal');
      }

    });
  });

  
});





