import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import net from "node:net";
import { mockOnboardingApi, catalogId } from "./helpers/onboarding-api-fixture.mjs";

const port = await new Promise(resolve => {
  const server = net.createServer();
  server.listen(0, "127.0.0.1", () => { const port = server.address().port; server.close(() => resolve(port)); });
});
const appUrl = process.env.APP_URL ?? `http://localhost:${port}`;
const server = process.env.APP_URL ? null : spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(port)], {
  cwd: process.cwd(), stdio: "ignore", windowsHide: true,
});
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
page.setDefaultTimeout(10000);
const runtimeErrors = [];
page.on("pageerror", error => runtimeErrors.push(error.message));
await page.addInitScript(() => localStorage.setItem("access_token", "playwright-access-token"));
const fixture = await mockOnboardingApi(page);
let releaseCatalogs;
const catalogsReady = new Promise(resolve => { releaseCatalogs = resolve; });
await page.route("**/api/v1/catalog/companies/top", async route => {
  await catalogsReady;
  await route.fallback();
});

try {
  const deadline = Date.now() + 60000;
  while (true) {
    try { if ((await fetch(appUrl)).status < 500) break; } catch { /* server starting */ }
    if (Date.now() > deadline) throw new Error("Next dev server did not start");
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  fixture.failStatus = true;
  await page.goto(`${appUrl}/onboarding`);
  await page.getByText("Не удалось проверить статус профиля. Попробуйте ещё раз.").waitFor();
  await page.getByRole("button", { name: "Повторить", exact: true }).click();
  const nickname = page.getByPlaceholder("Введи свой никнейм");
  await nickname.waitFor();
  assert.equal(await page.getByText("Загружаем профиль", { exact: true }).count(), 0, "Onboarding renders while catalogs are still pending");
  releaseCatalogs();
  const next = page.getByRole("button", { name: "Далее", exact: true });
  const countryCalls = () => fixture.calls.filter(call => call.path.endsWith("search_result") && call.query.type === "COUNTRY");
  assert.equal(countryCalls().length, 0, "Countries are not requested on onboarding entry");
  const nicknameCalls = () => fixture.calls.filter(call => call.path.endsWith("nickname/availability"));
  const minimumLengthError = page.getByText("Минимум 2 символа", { exact: true });
  const nicknameHint = page.getByText(/Мы используем именно/);
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 320, height: 700 }]) {
    await page.setViewportSize(viewport);
    await nickname.fill(" A ");
    assert.equal(await minimumLengthError.count(), 0, "Minimum length error stays hidden during typing");
    assert.equal(await nickname.getAttribute("aria-invalid"), "false");
    assert(await next.isDisabled(), "A short nickname blocks the next step before blur");

    const formBounds = () => Promise.all([nickname.boundingBox(), nicknameHint.boundingBox(), next.boundingBox()]);
    const beforeBlur = await formBounds();
    await nickname.blur();
    await minimumLengthError.waitFor();
    assert.equal(await nickname.getAttribute("aria-invalid"), "true");
    assert.deepEqual(await formBounds(), beforeBlur, "Showing a nickname error keeps the form in place");
    assert.equal(nicknameCalls().length, 0, "A short nickname is not checked for availability");

    await nickname.fill("B");
    await minimumLengthError.waitFor({ state: "hidden" });
    assert.deepEqual(await formBounds(), beforeBlur, "Editing a short nickname keeps the form in place");
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await nickname.fill("Skannek");
  assert.equal(nicknameCalls().length, 0, "Typing does not check nickname availability");
  await nickname.blur();
  await page.getByText("Никнейм уже занят", { exact: true }).waitFor();
  fixture.failNickname = true;
  await nickname.fill(" Available ");
  await nickname.blur();
  await page.getByText("Не удалось проверить никнейм. Попробуйте ещё раз.").waitFor();
  assert(!(await next.isDisabled()), "Failed availability check releases loading state");
  await nickname.focus();
  await nickname.blur();
  await page.waitForResponse(response => response.url().includes("nickname/availability") && response.status() === 200);
  const checkedNicknameCalls = nicknameCalls().length;
  await next.click();
  await page.getByRole("button", { name: /Компания API$/ }).waitFor();
  assert.equal(nicknameCalls().length, checkedNicknameCalls, "Next reuses successful blur validation");
  const steps = page.getByRole("tab");
  await steps.nth(0).click();
  await nickname.fill("");
  await steps.nth(1).click();
  await page.getByText("Заполните текущий шаг, чтобы продолжить", { exact: true }).waitFor();
  assert.equal(await steps.nth(0).getAttribute("aria-selected"), "true", "Stepper blocks leaving an empty nickname");
  await nickname.fill("Skannek");
  await steps.nth(1).click();
  await page.getByText("Никнейм уже занят", { exact: true }).waitFor();
  assert.equal(await steps.nth(0).getAttribute("aria-selected"), "true", "Stepper checks nickname availability");
  await nickname.fill(" Available ");
  await steps.nth(1).click();
  await page.getByRole("button", { name: /Компания API$/ }).waitFor();
  const companyInput = page.getByPlaceholder("Название компании");
  const companyCard = page.getByRole("button", { name: /Компания API$/ });
  const companyCards = page.locator('[data-motion="company"]');
  const yandexLogo = 'img[src="/company-logos/yandex.png"]';
  for (const logo of [companyCard.locator(yandexLogo), page.getByRole("button", { name: "OZON", exact: true }).locator('img[src="/company-logos/ozon.png"]')]) {
    await logo.waitFor();
    await page.waitForFunction(image => image.complete && image.naturalWidth === 100, await logo.elementHandle());
  }
  assert.equal(await companyCards.nth(2).locator("img").count(), 0, "Companies without logo keys keep their card fallback");
  const cardSizes = () => companyCards.evaluateAll(cards => cards.map(card => ({
    height: card.offsetHeight,
    top: card.offsetTop,
  })));
  const desktopCards = await cardSizes();
  assert.equal(new Set(desktopCards.map(card => card.height)).size, 1, "The longest company sets the height for all cards");
  assert(desktopCards[0].height > 116, "The cards grow to fit a multi-line name");
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileCards = await cardSizes();
  assert.equal(new Set(mobileCards.map(card => card.top)).size, 2, "Company cards wrap on narrow screens");
  assert.equal(new Set(mobileCards.map(card => card.height)).size, 1, "Company cards match in height across multiple rows");
  await page.setViewportSize({ width: 1440, height: 1000 });
  const companyField = page.locator(".MuiOutlinedInput-root").filter({ has: companyInput });
  const ozonLogo = 'img[src="/company-logos/ozon.png"]';
  const selectedLogo = companyField.locator(ozonLogo);
  const ozonSearch = page.waitForResponse(response => response.url().includes("search_result") && new URL(response.url()).searchParams.get("query") === "OZ");
  await companyInput.fill("OZ");
  await ozonSearch;
  const ozonResult = page.getByRole("option", { name: "OZON", exact: true });
  const resultLogo = ozonResult.locator(ozonLogo);
  await resultLogo.waitFor();
  assert.equal((await resultLogo.boundingBox()).width, 28, "The search result displays the 28px company logo");
  await ozonResult.click();
  assert.equal(await companyInput.inputValue(), "OZON");
  await selectedLogo.waitFor();
  assert.equal((await selectedLogo.boundingBox()).width, 28, "The selected company displays the same 28px logo in the field");
  await page.getByRole("button", { name: "Очистить поиск" }).click();
  await selectedLogo.waitFor({ state: "detached" });
  assert.equal(await companyInput.inputValue(), "");
  await companyCard.click();
  await companyField.locator(yandexLogo).waitFor();
  assert.equal(await companyInput.inputValue(), "Компания API");
  assert.equal(await companyCard.getAttribute("aria-pressed"), "true");
  assert(await next.isEnabled(), "Company card confirms the selection");
  const companyCardTop = (await companyCard.boundingBox()).y;
  await companyInput.fill("Новая");
  await companyField.locator(yandexLogo).waitFor({ state: "detached" });
  assert(await next.isDisabled(), "Editing a confirmed company requires another selection");
  const companyResult = page.getByRole("option", { name: "Новая компания", exact: true });
  await companyResult.waitFor();
  assert(await companyCard.isVisible(), "Popular company remains visible during search");
  assert.equal(await page.getByRole("button", { name: /Новая компания$/ }).count(), 0, "Company search result is not a card");
  assert.equal((await companyCard.boundingBox()).y, companyCardTop, "Company results do not shift cards down");
  await companyResult.click();
  assert(await companyCard.isVisible(), "Popular company remains visible after selection");
  await next.click();
  const countryInput = page.getByPlaceholder("Название страны");
  await countryInput.fill("Рос");
  await page.getByRole("option", { name: "Россия", exact: true }).click();
  const cityInput = page.getByPlaceholder("Название города");
  const cityCard = page.getByRole("button", { name: "Москва", exact: true });
  await cityCard.click();
  assert.equal(await cityInput.inputValue(), "Москва");
  assert.equal(await cityCard.getAttribute("aria-pressed"), "true");
  assert(await next.isEnabled(), "City card confirms the selection");
  const cityCardTop = (await cityCard.boundingBox()).y;
  await cityInput.fill("Тве");
  const cityResult = page.getByRole("option", { name: "Тверь", exact: true });
  await cityResult.waitFor();
  assert(await cityCard.isVisible(), "Popular city remains visible during search");
  assert.equal((await cityCard.boundingBox()).y, cityCardTop, "City results do not shift cards down");
  assert.equal(await page.getByRole("button", { name: "Тверь", exact: true }).count(), 0, "City search result is not a card");
  await cityInput.press("Enter");
  assert(await next.isEnabled(), "Selecting a city from the list with Enter confirms it");
  assert(await cityCard.isVisible(), "Popular city remains visible after selection");
  await countryInput.fill("Каз");
  await page.getByRole("option", { name: "Казахстан", exact: true }).click();
  assert(countryCalls().some(call => call.query.query === "Каз"), "Countries load from user input");
  assert(countryCalls().every(call => call.query.query.trim()), "Country search never sends an empty query");
  await next.click();
  const professionInput = page.getByPlaceholder("Название профессии");
  const frontendCard = page.getByRole("button", { name: "Frontend API", exact: true });
  const backendCard = page.getByRole("button", { name: "Backend API", exact: true });
  const firstTopRequest = page.waitForRequest(request => request.url().includes("skills/top") && request.url().includes(catalogId(2)));
  await frontendCard.click();
  assert.equal(await professionInput.inputValue(), "Frontend API");
  assert.equal(await frontendCard.getAttribute("aria-pressed"), "true");
  assert(await next.isEnabled(), "Profession card confirms the selection");
  await firstTopRequest;
  assert(await backendCard.isVisible(), "Other profession cards remain visible after selection");
  const professionCardTop = (await frontendCard.boundingBox()).y;
  await professionInput.fill("Диз");
  const professionResult = page.getByRole("option", { name: "Дизайнер API", exact: true });
  await professionResult.waitFor();
  assert(await frontendCard.isVisible() && await backendCard.isVisible(), "Profession cards remain visible during search");
  assert.equal((await frontendCard.boundingBox()).y, professionCardTop, "Profession results do not shift cards down");
  assert.equal(await page.getByRole("button", { name: "Дизайнер API", exact: true }).count(), 0, "Profession search result is not a card");
  await professionResult.click();
  assert(!(await next.isDisabled()), "Search results can be confirmed from the list");
  await backendCard.click();
  assert.equal(await professionInput.inputValue(), "Backend API");
  assert(await next.isEnabled(), "Clicking another profession card confirms the new selection");
  await next.click();
  const experience = page.locator("#work-experience");
  for (const [value, error] of [
    ["0", "Минимум 1 год"],
    ["51", "Максимум 50 лет"],
    ["0.5", "Указать можно только целое число"],
  ]) {
    await experience.fill(value);
    await page.getByText(error, { exact: true }).waitFor();
    assert(await next.isDisabled(), `Invalid experience ${value} blocks continuation`);
  }
  for (const value of ["1", "50", "5"]) {
    await experience.fill(value);
    assert(!(await next.isDisabled()), `Backend-valid experience ${value} is accepted`);
  }
  await page.getByRole("switch").check();
  await page.locator("#company-grade").fill("IC5");
  await next.click();
  const salary = page.locator("#salary");
  await salary.fill("28 000");
  await page.getByRole("switch", { name: "Указать премию" }).check();
  const bonus = page.locator("#bonus");
  await bonus.fill("0");
  for (const currency of ["Рубли", "Доллары"]) {
    await page.getByRole("button", { name: currency, exact: true }).click();
    for (const field of [salary, bonus]) {
      for (const [value, error] of [
        ["-1", "Только целые числа, без знаков"],
        ["2 000 001", "Максимум 2 000 000"],
        ["0.1", "Только целые числа, без знаков"],
      ]) {
        await field.fill(value);
        await page.getByText(error, { exact: true }).waitFor();
        assert(await next.isDisabled(), `Invalid amount ${value} in ${currency} blocks continuation`);
      }
      const minimum = field === salary && currency === "Рубли" ? "28 000" : "0";
      for (const value of ["2 000 000", minimum]) {
        await field.fill(value);
        assert(!(await next.isDisabled()), `Backend-valid amount ${value} in ${currency} is accepted`);
      }
    }
  }
  await page.getByRole("button", { name: "Рубли", exact: true }).click();
  await salary.fill("27 999");
  await page.getByText("Минимум 28 000", { exact: true }).waitFor();
  assert(await next.isDisabled(), "The existing ruble salary minimum is preserved");
  await salary.fill("28 000");
  await bonus.fill("2 000 000");
  await next.click();
  const search = page.getByPlaceholder("Введите навык");
  await search.click();
  const unknownSkillResponse = page.waitForResponse(response => response.url().includes("search_result") && new URL(response.url()).searchParams.get("query") === "Несуществующий навык");
  await search.fill("Несуществующий навык");
  await search.press("Enter");
  assert.equal(await page.getByTestId("skills-count").innerText(), "0/20", "Enter cannot add arbitrary text before search completes");
  await unknownSkillResponse;
  await page.getByText("Ничего не найдено", { exact: true }).waitFor();
  await search.press("Enter");
  assert.equal(await search.inputValue(), "Несуществующий навык", "Unmatched draft stays available for editing");
  assert.equal(await page.getByTestId("skills-count").innerText(), "0/20", "Enter cannot add an unknown skill");
  assert(await next.isDisabled(), "Unknown text does not satisfy the required skills step");
  await search.fill("");
  await page.getByRole("heading", { name: "Выбери свои навыки?", exact: true }).click();
  await page.getByRole("button", { name: "Backend Skill", exact: true }).click();
  assert.equal(await page.getByTestId("skills-count").innerText(), "1/20", "Catalog suggestions remain selectable");
  await search.click();
  await search.fill("Новый");
  await page.getByRole("option", { name: "Новый навык API", exact: true }).click();
  assert.equal(await page.getByTestId("skills-count").innerText(), "2/20");
  await page.keyboard.press("Escape");
  await page.getByRole("listbox", { name: "Навыки" }).waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Удалить Новый навык API", exact: true }).click();
  assert.equal(await page.getByRole("listbox", { name: "Навыки" }).count(), 0, "Deleting a chip does not open the skill list");
  await search.click();
  await search.fill("Новый навык API");
  await page.getByRole("option", { name: "Новый навык API", exact: true }).waitFor();
  await search.press("Enter");
  assert.equal(await page.getByTestId("skills-count").innerText(), "2/20", "Enter adds a matching catalog skill by ID");
  await search.fill("Новый навык API");
  await search.press("Enter");
  assert.equal(await page.getByTestId("skills-count").innerText(), "2/20", "Enter cannot duplicate a catalog skill");
  await page.waitForTimeout(750);
  assert.equal(await page.getByText("Frontend Skill", { exact: true }).count(), 0, "Stale top-skills response is ignored");
  await next.click();
  await page.getByText("Backend Skill", { exact: true }).waitFor();
  await page.getByText("Новый навык API", { exact: true }).waitFor();
  const review = page.getByTestId("review-profile-card");
  await review.getByText(/IC5/).waitFor();
  assert.equal(await page.locator('img[src^="/company-logos/"]').count(), 0, "A non-top company has no logo on review");
  await steps.nth(1).click();
  await companyCard.click();
  await steps.nth(7).click();
  const reviewLogo = page.locator(yandexLogo);
  await reviewLogo.waitFor();
  await page.waitForFunction(image => image.complete && image.naturalWidth === 100, await reviewLogo.elementHandle());
  await steps.nth(4).click();
  assert.equal(await page.locator("#company-grade").inputValue(), "IC5", "Text company grade survives navigation");
  await steps.nth(7).click();
  await steps.nth(1).click();
  await page.getByPlaceholder("Название компании").fill("");
  await steps.nth(0).click();
  await nickname.waitFor();
  await steps.nth(7).click();
  await page.getByText("Заполните текущий шаг, чтобы продолжить", { exact: true }).waitFor();
  assert.equal(await steps.nth(0).getAttribute("aria-selected"), "true", "Stepper cannot skip an invalid intermediate step");
  await steps.nth(1).click();
  await page.getByPlaceholder("Название компании").fill("Новая");
  await companyResult.click();
  await steps.nth(7).click();
  await page.getByText("Новый навык API", { exact: true }).waitFor();
  let failedSubmission;
  await page.route("**/api/v1/onboarding", async route => {
    failedSubmission = route.request().postDataJSON();
    await route.fulfill({ status: 503, json: { success: false } });
  }, { times: 1 });
  const save = page.getByRole("button", { name: "А теперь к графикам!", exact: true });
  await save.click();
  await page.getByText("Не удалось сохранить профиль. Попробуйте еще раз.", { exact: true }).waitFor();
  assert.equal(Object.hasOwn(failedSubmission, "companyGrade"), false, "Text grade is omitted even on failed submission");
  assert.deepEqual(failedSubmission.skillIds, [catalogId(7), catalogId(10)], "Save attempts include selected catalog skill IDs");
  await page.getByTestId("review-profile-card").getByText(/IC5/).waitFor();
  await steps.nth(4).click();
  assert.equal(await page.locator("#company-grade").inputValue(), "IC5", "Text company grade survives save failure");
  await steps.nth(7).click();
  await save.click();
  await page.waitForURL(`${appUrl}/`);
  assert.equal(fixture.saved.nickname, "Available");
  assert.equal(fixture.saved.companyId, catalogId(9));
  assert.equal(fixture.saved.professionId, catalogId(3));
  assert.equal(fixture.saved.countryId, catalogId(8));
  assert.equal(fixture.saved.workExperienceYears, 5);
  assert.equal(fixture.saved.salary, 28000);
  assert.equal(fixture.saved.bonus, 2000000);
  assert.equal(fixture.saved.currency, "RUB");
  assert.deepEqual(fixture.saved.skillIds, [catalogId(7), catalogId(10)], "Final POST preserves selected skill IDs after retry");
  assert.equal(Object.hasOwn(fixture.saved, "companyGrade"), false, "Company grade is absent from the saved DTO");
  const searchCalls = fixture.calls.filter(call => call.path.endsWith("search_result"));
  assert(searchCalls.some(call => call.query.type === "SKILL" && call.query.query === "Новый"));
  assert(searchCalls.every(call => call.query.type && !call.query["request[type]"]));
  assert(fixture.calls.every(call => call.authorization === "Bearer playwright-access-token"));
  await page.goto(`${appUrl}/onboarding`);
  await page.waitForURL(`${appUrl}/`);
  fixture.completed = false;
  await page.reload();
  await page.waitForURL(`${appUrl}/onboarding`);
  await nickname.waitFor();
  assert.deepEqual(runtimeErrors, []);
  console.log("PASS: status routing/retry, real catalog IDs, nickname availability/retry, profession skills/stale responses, remote skill/company search, DTO save.");
} catch (error) {
  console.error("Rendered page:", await page.locator("body").innerText());
  console.error("API calls:", fixture.calls);
  throw error;
} finally {
  await browser.close();
  server?.kill();
}
