import { readFileSync } from 'node:fs';
import vm from 'node:vm';
// Fail early with an exact filename/line/column if the RPG layer cannot parse.
new vm.Script(readFileSync('rpg.js', 'utf8'), { filename: 'rpg.js' });
new vm.Script(readFileSync('desperado-club.js', 'utf8'), { filename: 'desperado-club.js' });
new vm.Script(readFileSync('yearbook.js', 'utf8'), { filename: 'yearbook.js' });

import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', error => errors.push({message:error.message,stack:error.stack}));
page.on('console', msg => { if(msg.type()==='error') errors.push({message:msg.text(),stack:'console'}); });

const seed = {
  daily: {
    [new Date().toISOString().slice(0,10)]: {
      todo: [{ id: 'smoke-task-1', text: 'Smoke test quest', done: false }],
      sleep: 7
    }
  },
  habits: [
    { name: 'Smoke habit', freq: 'Daily', done: [new Date().getFullYear()+'-01-01', new Date().getFullYear()+'-01-02'] },
    { name: '♥️', freq: 'Daily', done: [new Date().getFullYear()+'-01-02'] }
  ],
  dogs: [
    { name: 'Test Dog One', breed: 'Cairn Terrier', age: '8', weight: '20 lb', medications: 'None', allergies: 'None', notes: 'Profile test', symptoms: [{ symptom: 'Itching', date: '2026-11-01', severity: 'Mild', kind: 'New symptom', duration: '1 day', notes: 'Original entry' }] },
    { name: 'Test Dog Two', breed: 'Cairn Terrier', symptoms: [] }
  ],
  books: [{ name: 'Test Book', author: 'Test Author', status: 'Reading', pages: '10', total: '100' }],
  hobbies: [], recipes: [], income: [], expenses: [], bills: [], workDays: {}, occ: [], layoffs: [], art: {}, prefs: { waterGoal: 8 }
};
await page.addInitScript(data => localStorage.setItem('crawler-command-center', JSON.stringify(data)), seed);
await page.goto('http://127.0.0.1:4173', { waitUntil: 'load' });
await page.waitForSelector('#view');
await page.waitForFunction(() => document.querySelector('#nav')?.getAttribute('aria-hidden') === 'true');

console.log('PAGE ERRORS:', errors);
assert.equal(await page.locator('#nav').isVisible(), false, 'top navigation should be hidden');
assert.match(await page.locator('#view').innerText(), /BOSS BATTLES/i, 'dashboard should include the Boss Battles tile');
assert.match(await page.locator('#view').innerText(), /THE SYSTEM/i, 'dashboard should include the System announcer');
assert.match(await page.locator('#view').innerText(), /ACTIVE QUESTS/i, 'dashboard should include the active quest panel');
assert.match(await page.locator('#view').innerText(), /CRAWLER VITALITY ASSESSMENT/i, 'dashboard should include the vitality tile');

// Desperado Club: migrate the former heart habit, add/edit/delete private daily entries.
assert.match(await page.locator('#view').innerText(), /THE DESPERADO CLUB/, 'dashboard should include the Desperado Club tile');
await page.evaluate(() => go('desperadoClub'));
assert.match(await page.locator('#view').innerText(), /YEAR IN PIXELS/);
const dcMigrated = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')));
assert.ok(dcMigrated.desperadoClub.entries[new Date().getFullYear()+'-01-02'].types.includes('sex'), 'old heart habit dates should migrate into the new tracker');
assert.equal(dcMigrated.habits.some(h => h.name === '♥️'), false, 'the heart habit should be removed from Habits');
const dcToday = await page.evaluate(() => { const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); });
await page.locator('.dc-pixel[title^="'+dcToday+'"]').click();
await page.locator('#dcEntryForm input[value="sex"]').check();
await page.locator('#dcEntryForm input[value="affection"]').check();
await page.locator('#dcNotes').fill('Desperado Club smoke test note');
await page.getByRole('button', { name: 'SAVE ENTRY' }).click();
let dcSaved = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).desperadoClub.entries);
assert.deepEqual(dcSaved[dcToday].types, ['sex','affection']);
assert.equal(dcSaved[dcToday].notes, 'Desperado Club smoke test note');
await page.locator('#dcEntryForm input[value="affection"]').uncheck();
await page.locator('#dcNotes').fill('Edited private note');
await page.getByRole('button', { name: 'SAVE ENTRY' }).click();
dcSaved = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).desperadoClub.entries);
assert.deepEqual(dcSaved[dcToday].types, ['sex'], 'existing entries should be editable');
assert.equal(dcSaved[dcToday].notes, 'Edited private note');
page.once('dialog', dialog => dialog.accept());
await page.getByRole('button', { name: 'DELETE ENTRY' }).click();
dcSaved = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).desperadoClub.entries);
assert.equal(dcSaved[dcToday], undefined, 'entries should be deletable');
await page.evaluate(() => go('habits'));
assert.doesNotMatch(await page.locator('#view').innerText(), /♥️/, 'the old heart habit should no longer appear on the Habits page');


// Neighborhood boss, objective completion, defeat, trophy and XP
await page.evaluate(() => go('dungeon'));
await page.locator('#rpgBossForm input[name="name"]').fill('Neighborhood Test Boss');
await page.locator('#rpgBossForm select[name="tier"]').selectOption('Neighborhood Boss');
await page.locator('#rpgBossForm textarea[name="objectives"]').fill('Complete smoke test objective');
await page.locator('#rpgBossForm button').last().click();
await page.getByText('Neighborhood Test Boss', { exact: true }).waitFor();
await page.locator('input[type="checkbox"]').last().check();
await page.getByRole('button', { name: 'Confirm boss defeat' }).click();
await page.waitForFunction(() => JSON.parse(localStorage.getItem('crawler-command-center')).rpg.trophies.length === 1);
assert.ok(await page.locator('#view').innerText().then(t => t.includes('DEFEATED')));

// Borough bosses can be registered in the current RPG implementation.
await page.locator('#rpgBossForm input[name="name"]').fill('Borough Test Boss');
await page.locator('#rpgBossForm select[name="tier"]').selectOption('Borough Boss');
await page.locator('#rpgBossForm button').last().click();
await page.getByText('Borough Test Boss', { exact: true }).waitFor();
assert.match(await page.locator('#view').innerText(), /UNLOCKED/, 'registered borough boss should be unlocked');

await page.evaluate(() => go('achievements'));
assert.match(await page.locator('#view').innerText(), /Neighborhood Test Boss/, 'trophy should be retained');
await page.evaluate(() => go('achievements'));
assert.match(await page.locator('#view').innerText(), /Boss Problems/, 'first boss achievement should unlock');

// Daily page: selected rest button, removed Other drinks field, currency inputs
await page.evaluate(() => go('daily'));
// Daily quests are one-time daily to-dos, not recurring tasks.
await page.locator('#structuredQuestForm input[name="name"]').fill('Wash dishes');
assert.equal(await page.locator('#structuredQuestForm input[name="type"]').inputValue(), 'Daily', 'all new quests must be daily');
assert.equal(await page.locator('#structuredQuestForm select[name="type"]').count(), 0, 'quest type selector must be removed');
await page.locator('#structuredQuestForm button[type="submit"]').click();
assert.match(await page.locator('#view').innerText(), /Wash dishes/, 'daily quest should be created');
await page.evaluate(() => go('home'));
assert.match(await page.locator('#view').innerText(), /Wash dishes/, 'active quests should appear on dashboard');
await page.evaluate(() => go('daily'));
await page.getByRole('button', { name: 'Complete quest' }).click();
assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).rpg.quests[0].completed), true, 'quest should be permanently completed');
await page.evaluate(() => go('home'));
assert.equal(await page.locator('#view .quest-row').count(), 0, 'completed one-time quest must not reappear in the active dashboard list');
await page.evaluate(() => go('daily'));
await page.locator('#dailyDate').fill('2026-11-05');
await page.locator('textarea[name="notes"]').fill('Saved on selected date');
await page.getByRole('button', { name: 'Save Daily Record' }).click();
assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).daily['2026-11-05'].notes), 'Saved on selected date');
await page.evaluate(() => go('daily'));
const restButton = page.getByRole('button', { name: '7h' });
await restButton.click();
assert.ok((await restButton.getAttribute('class')).includes('primary'), 'selected rest button should remain highlighted');
assert.equal(await page.locator('input[name="sleep"]').count(), 0, 'sleep should be selected only with the hour buttons');
assert.equal(await page.locator('input[name="otherDrinks"]').count(), 0, 'Other drinks field should be removed');
assert.equal(await page.locator('input[name="moneyIn"]').getAttribute('type'), 'number', 'Gold gained should be numeric');
assert.equal(await page.locator('input[name="moneyOut"]').getAttribute('type'), 'number', 'Gold spent should be numeric');
assert.equal(await page.locator('text=Gold gained ($)').count(), 1, 'Gold gained label should appear once');
assert.equal(await page.locator('text=Gold spent ($)').count(), 1, 'Gold spent label should appear once');
assert.equal(await page.locator('#view .money-field').count(), 2, 'both daily gold fields should display a dollar prefix');
assert.equal(await page.locator('input[name="moneyIn"]').getAttribute('step'), '0.01');
await page.evaluate(() => go('budget'));
assert.equal(await page.locator('#view .money-field').count(), 3, 'income, expense and bill amounts should display dollar prefixes');
assert.equal(await page.locator('#view input[name="amount"]').count(), 3);
assert.equal(await page.locator('#view input[name="amount"]').first().getAttribute('step'), '0.01');

// Reading library cards are clean; book editing and page logging live inside book detail.
await page.evaluate(() => go('reading'));
await page.getByRole('button', { name: '+ Add a book' }).click();
await page.locator('#bookForm input[name="name"]').fill('New Test Book');
await page.locator('#bookForm button[type="submit"]').click();
await page.getByText('New Test Book', { exact: true }).waitFor();
const newBookIndex = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).books.findIndex(b => b.name === 'New Test Book'));
assert.equal(await page.locator('.bookcard').nth(newBookIndex).locator('input,select').count(), 0, 'library cards should not expose editable fields');
await page.locator('.bookcard').nth(newBookIndex).click();
await page.locator('#bookProgressForm select[name="status"]').selectOption('Finished');
await page.locator('#bookProgressForm button[type="submit"]').click();
assert.equal(await page.locator('#bookProgressForm select[name="status"]').inputValue(), 'Finished');
await page.locator('#bookLogForm input[name="count"]').fill('12');
await page.locator('#bookLogForm button[type="submit"]').click();
assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).books.find(b => b.name === 'New Test Book').readingLog.length), 1, 'reading sessions should be logged from the book detail page');
await page.getByRole('button', { name: '← Back to Library' }).click();
// Pet detail should show one pet only, retain and edit symptom history
await page.evaluate(() => go('dogs'));
await page.evaluate(() => petDetail(0));
await page.getByRole('button', { name: 'Edit profile' }).click();
assert.equal(await page.locator('#petEdit input[name="name"]').inputValue(), 'Test Dog One');
assert.equal(await page.locator('#view').locator('input[name="name"]').count(), 1, 'only the selected pet profile should be rendered');
assert.doesNotMatch(await page.locator('#view').innerText(), /Test Dog Two/, 'other pet profiles must not appear in detail view');
await page.locator('#petEdit input[name="name"]').fill('Edited Test Dog');
await page.getByRole('button', { name: 'Save profile' }).click();
assert.equal(await page.locator('#petEdit input[name="name"]').inputValue(), 'Edited Test Dog', 'pet profile edits should save');
assert.equal(await page.locator('#petSym0 textarea[name="notes"]').inputValue(), 'Original entry', 'existing symptom history must remain');
await page.evaluate(() => editPetSymptom(0, 0));
await page.locator('#petSym0').waitFor({ state: 'visible' });
await page.locator('#petSym0 input[name="symptom"]').fill('Edited itching');
await page.locator('#petSym0 button').first().click();
assert.equal(await page.locator('#petSym0 input[name="symptom"]').inputValue(), 'Edited itching', 'symptom entries should be editable and saved');
const savedPet = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).dogs[0]);
assert.equal(savedPet.name, 'Edited Test Dog');
assert.equal(savedPet.symptoms[0].symptom, 'Edited itching');

// Status Effect Registry: add, edit and delete personal wellness records.
await page.evaluate(() => go('wellness'));
assert.match(await page.locator('#view').innerText(), /STATUS EFFECT REGISTRY/);
await page.locator('#wellnessForm input[name="symptom"]').fill('Test headache');
await page.locator('#wellnessForm select[name="severity"]').selectOption('Moderate');
await page.locator('#wellnessForm select[name="mood"]').selectOption('Low');
await page.locator('#wellnessForm select[name="energy"]').selectOption('2');
await page.locator('#wellnessForm input[name="sleep"]').fill('6.5');
await page.locator('#wellnessForm input[name="triggers"]').fill('Smoke test trigger');
await page.locator('#wellnessForm textarea[name="notes"]').fill('Original wellness note');
await page.locator('#wellnessForm button[type="submit"]').click();
assert.match(await page.locator('#view').innerText(), /Test headache/);
let wellnessData = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).wellness);
assert.equal(wellnessData.length, 1);
assert.equal(wellnessData[0].sleep, '6.5');
await page.locator('.wellness-entry summary').click();
await page.locator('.wellness-edit input[name="symptom"]').fill('Edited headache');
await page.locator('.wellness-edit button[type="submit"]').click();
wellnessData = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).wellness);
assert.equal(wellnessData[0].symptom, 'Edited headache', 'wellness entries should be editable');
await page.locator('.wellness-entry summary').click();
page.once('dialog', dialog => dialog.accept());
await page.locator('.wellness-entry button.danger').click();
wellnessData = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).wellness);
assert.equal(wellnessData.length, 0, 'wellness entries should be deletable');

// Stats should contain visual progress bars; settings remains reachable
await page.evaluate(() => go('stats'));
assert.ok(await page.locator('#view .rpgbar').count() >= 2, 'stats should show HP/progress bars');
const habitYear = new Date().getFullYear();
const habitYearDays = ((habitYear%4===0&&habitYear%100!==0)||habitYear%400===0)?366:365;
assert.match(await page.locator('#view').innerText(), new RegExp('2/'+habitYearDays), 'stats should show annual habit completion counts');
await page.evaluate(() => go('habits'));
page.once('dialog', dialog => dialog.accept());
await page.getByRole('button', { name: 'Delete Smoke habit' }).click();
assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')).habits.length), 0, 'habits should be deletable');
await page.evaluate(() => {
  db.desperadoClub.entries[today()] = { types: ['sex', 'affection', 'connection'], notes: 'PRIVATE TEST NOTE MUST NOT APPEAR' };
  save();
});
await page.evaluate(() => go('yearbook'));
assert.match(await page.locator('#view').innerText(), /CRAWLER YEARBOOK/, 'annual review should be reachable');
assert.match(await page.locator('#view').innerText(), /THE DESPERADO CLUB/, 'annual review should retain a private club section');
assert.match(await page.locator('#view').innerText(), /SEXUAL HEALTH DAYS LOGGED/i, 'annual review should include Desperado Club sexual health totals');
assert.match(await page.locator('#view').innerText(), /AFFECTION DAYS/i, 'annual review should include affection totals');
assert.match(await page.locator('#view').innerText(), /MEANINGFUL CONNECTION DAYS/i, 'annual review should include connection totals');
assert.doesNotMatch(await page.locator('#view').innerText(), /PRIVATE TEST NOTE MUST NOT APPEAR/, 'private Desperado Club notes must not appear in annual summary');
await page.evaluate(() => window.dccArchiveYear(new Date().getFullYear()));
const annual = await page.evaluate(() => JSON.parse(localStorage.getItem('crawler-command-center')));
assert.ok(annual.yearlyReports?.[String(new Date().getFullYear())]?.archived, 'year-end snapshot should be saved');
assert.equal(annual.yearlyReports?.[String(new Date().getFullYear())]?.desperadoSexDays, 1, 'annual snapshot should include sexual health day totals');
assert.equal(annual.yearlyReports?.[String(new Date().getFullYear())]?.desperadoAffectionDays, 1, 'annual snapshot should include affection totals');
assert.equal(annual.yearlyReports?.[String(new Date().getFullYear())]?.desperadoConnectionDays, 1, 'annual snapshot should include meaningful connection totals');
assert.ok(annual.desperadoClub?.entries, 'annual review must preserve the existing private club archive');
assert.ok(annual.daily, 'annual review must preserve daily history');
await page.evaluate(() => go('home'));
assert.match(await page.locator('#view').innerText(), /CRAWLER YEARBOOK/, 'dashboard should expose the annual review tile');
await page.evaluate(() => go('settings'));
assert.match(await page.locator('#view').innerText(), /BACKUP & RESTORE/, 'settings should remain accessible');
assert.deepEqual(errors, [], 'browser should have no uncaught page errors');

await browser.close();
console.log('Crawler Command Center smoke tests passed.');
