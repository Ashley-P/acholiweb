import { test, expect, type Page } from './fixtures';

test.beforeEach(async ({ request }, testInfo) => {
  const reset = await request.post('/api/reset', {
    headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' },
  });
  expect(reset.ok()).toBeTruthy();
});

async function switchIdentity(page: Page, accountId: string) {
  await Promise.all([
    page.waitForResponse(response => response.url().endsWith('/api/bootstrap') && response.request().headers()['x-actor-id'] === accountId && response.ok()),
    page.getByRole('combobox', { name: 'Demo identity' }).selectOption(accountId),
  ]);
  await expect(page.getByRole('combobox', { name: 'Demo identity' })).toHaveValue(accountId);
}

async function navigate(page: Page, label: string) {
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: label, exact: true }).click();
}

test('a minimal new-person account becomes the acting identity and survives reload', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Create account/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Create a demo account' });
  await dialog.getByLabel('Display name').fill('E2E New Member');
  await dialog.getByLabel(/^Birth year/).fill('1990');
  await dialog.getByRole('button', { name: 'Create account & switch' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Demo identity' }).locator('option:checked')).toContainText('E2E New Member');
  await page.getByRole('button', { name: /^Explore my family/ }).click();
  await expect(page.getByRole('heading', { name: 'E2E New Member', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit person', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Demo identity' }).locator('option:checked')).toContainText('E2E New Member');
});

test('linking an existing accountless person creates an account without duplicating the person', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Create account/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Create a demo account' });
  await dialog.getByRole('radio', { name: 'Existing person' }).check();
  await dialog.getByLabel('Find an accountless person').fill('Daniel Owor');
  await dialog.getByRole('combobox', { name: 'Person to link' }).selectOption('p007');
  await dialog.getByRole('button', { name: 'Create account & switch' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Demo identity' }).locator('option:checked')).toContainText('Daniel Owor');
  await expect(page.locator('.overview-stats > div').filter({ hasText: 'People in the registry' }).locator('dd')).toHaveText('20');
  await page.getByRole('button', { name: /^Explore my family/ }).click();
  await expect(page.getByRole('heading', { name: 'Daniel Owor', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit person', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create linked account', exact: true })).toHaveCount(0);
});

test('an authorized person edit updates discovery and both place breakdowns', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Explore my family/ }).click();
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  const dialog = page.getByRole('region', { name: 'Edit person details' });
  await dialog.getByLabel('Display name').fill('E2E Changed Person');
  await dialog.getByLabel('Current residence').fill('E2E Review Town, Uganda');
  await dialog.getByLabel('Ancestral / home area').fill('E2E Review Home, Uganda');
  await dialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E Changed Person', exact: true })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'People & families', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search people' }).fill('E2E Changed Person');
  const card = page.locator('.person-card').filter({ has: page.getByRole('heading', { name: 'E2E Changed Person', exact: true }) });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('E2E Review Town, Uganda');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Overview', exact: true }).click();
  const residences = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Current residence', exact: true }) });
  await residences.getByRole('button', { name: 'Explore E2E Review Town, Uganda, 1', exact: true }).click();
  await expect(page.locator('.person-card')).toHaveCount(1);
  await expect(page.locator('.person-card')).toContainText('E2E Changed Person');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Overview', exact: true }).click();
  const homes = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Ancestral / home area', exact: true }) });
  await homes.getByRole('button', { name: 'Explore E2E Review Home, Uganda, 1', exact: true }).click();
  await expect(page.locator('.person-card')).toHaveCount(1);
  await expect(page.locator('.person-card')).toContainText('E2E Changed Person');
});

test('separate review identities approve, revoke and deny named information requests', async ({ page }, testInfo) => {
  const identityReason = 'Synthetic review: demonstrate an approval decision.';
  const phoneReason = 'E2E phone request for a review decision';
  await page.goto('/');
  await switchIdentity(page, 'a-steward');
  await navigate(page, 'Requests');
  const identityDecision = page.locator('.request-card').filter({ hasText: identityReason });
  await identityDecision.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(identityDecision.getByText('approved', { exact: true })).toBeVisible();

  await switchIdentity(page, 'a-requester');
  await navigate(page, 'Requests');
  await page.getByRole('button', { name: 'My outgoing requests', exact: true }).click();
  await page.locator('.consent-group').filter({ hasText: identityReason }).getByRole('heading', { level: 2 }).getByRole('button').click();
  await expect(page.getByRole('heading', { name: 'Sam Ocen', exact: true })).toBeVisible();
  await expect(page.getByText('Identity protected', { exact: true })).toHaveCount(0);
  await expect(page.locator('.contact-list').getByText('Restricted', { exact: true })).toHaveCount(2);

  await switchIdentity(page, 'a-steward');
  await navigate(page, 'Requests');
  await page.locator('.request-card').filter({ hasText: identityReason }).getByRole('button', { name: 'Revoke access', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm revocation', exact: true }).click();
  await expect(page.locator('.request-card').filter({ hasText: identityReason }).getByText('revoked', { exact: true })).toBeVisible();
  await switchIdentity(page, 'a-requester');
  await navigate(page, 'Requests');
  await page.getByRole('button', { name: 'My outgoing requests', exact: true }).click();
  await page.locator('.consent-group').filter({ hasText: identityReason }).getByRole('heading', { level: 2 }).getByRole('button').click();
  await expect(page.getByRole('heading', { name: 'Private minor', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Identity protected', exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('private-family.png'), fullPage: true });

  await navigate(page, 'People & families');
  await page.getByRole('searchbox', { name: 'Search people' }).fill('Grace Atim');
  await page.locator('.person-card').filter({ hasText: 'p002' }).click();
  await page.getByRole('button', { name: 'Request access', exact: true }).click();
  const requestDialog = page.getByRole('dialog', { name: 'Request information access' });
  await requestDialog.getByLabel('Reason for this request').fill(phoneReason);
  await requestDialog.getByRole('button', { name: 'Send request', exact: true }).click();
  await expect(requestDialog).not.toBeVisible();
  await switchIdentity(page, 'a-steward');
  await navigate(page, 'Requests');
  const phoneDecision = page.locator('.request-card').filter({ hasText: phoneReason });
  await phoneDecision.getByRole('button', { name: 'Deny', exact: true }).click();
  await expect(phoneDecision.getByText('denied', { exact: true })).toBeVisible();
  await switchIdentity(page, 'a-requester');
  await navigate(page, 'Requests');
  await page.getByRole('button', { name: 'My outgoing requests', exact: true }).click();
  await expect(page.locator('.request-card').filter({ hasText: phoneReason }).getByText('denied', { exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('requests.png'), fullPage: true });
});

test('subscription toggling gates edits while retaining saved skills and multiple businesses', async ({ page }, testInfo) => {
  await page.goto('/');
  await switchIdentity(page, 'a-basic');
  await navigate(page, 'Skills & businesses');
  await page.getByRole('button', { name: 'My saved work', exact: true }).click();
  await expect(page.locator('.own-profile')).toContainText('Catering');
  await expect(page.locator('.business-card')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Edit my skills', exact: true })).toBeDisabled();
  await expect(page.locator('.page-heading').getByRole('button', { name: /Add business/ })).toBeDisabled();

  await page.getByRole('button', { name: 'Turn demo subscription on', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Turn demo subscription off', exact: true })).toBeVisible();
  await page.locator('.page-heading').getByRole('button', { name: /Add business/ }).click();
  const businessDialog = page.getByRole('dialog', { name: 'Add a business' });
  await businessDialog.getByLabel('Business name').fill('E2E Review Studio');
  await businessDialog.getByLabel('Category', { exact: true }).fill('Education');
  await businessDialog.getByLabel('Location', { exact: true }).fill('Gulu City, Uganda');
  await businessDialog.getByLabel(/^Business description/).fill('An invented business for the browser review.');
  await businessDialog.getByRole('button', { name: 'Add business', exact: true }).click();
  await expect(businessDialog).not.toBeVisible();
  await page.getByRole('button', { name: 'My saved work', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E Review Studio', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit my skills', exact: true }).click();
  const skillsDialog = page.getByRole('dialog', { name: 'Edit professional profile' });
  await skillsDialog.getByLabel('Skills & professions').fill('E2E Design, E2E Teaching');
  await skillsDialog.getByRole('checkbox', { name: 'Available now', exact: true }).uncheck();
  await skillsDialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(skillsDialog).not.toBeVisible();

  await page.getByRole('button', { name: 'Turn demo subscription off', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Turn demo subscription on', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'My saved work', exact: true }).click();
  await expect(page.locator('.own-profile')).toContainText('E2E Design');
  await expect(page.locator('.own-profile')).toContainText('E2E Teaching');
  await expect(page.locator('.own-profile')).toContainText('Not currently available');
  await expect(page.getByRole('heading', { name: 'E2E Review Studio', exact: true })).toBeVisible();
  await expect(page.locator('.business-card')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Edit my skills', exact: true })).toBeDisabled();
  for (const edit of await page.getByRole('button', { name: 'Edit business', exact: true }).all()) await expect(edit).toBeDisabled();
  await page.screenshot({ path: testInfo.outputPath('businesses.png'), fullPage: true });
});

test('family links reference shared people and cross-account additions await the other controller', async ({ page, request }, testInfo) => {
  await page.goto('/');
  await page.getByRole('region', { name: 'Registry tools' }).getByRole('button', { name: 'Add person', exact: true }).click();
  const personDialog = page.getByRole('dialog', { name: 'Add a person' });
  await personDialog.getByLabel('Display name').fill('E2E Family Child');
  await personDialog.getByLabel(/^Birth year/).fill('2005');
  const createdResponse = page.waitForResponse(response => response.url().endsWith('/api/people') && response.request().method() === 'POST');
  await personDialog.getByRole('button', { name: 'Add person', exact: true }).click();
  const created = await (await createdResponse).json() as { id: string };
  await expect(personDialog).not.toBeVisible();
  await page.getByRole('button', { name: /^Explore my family/ }).click();
  await page.getByRole('button', { name: /Add relationship/ }).click();
  const relationship = page.getByRole('dialog', { name: 'Add a family relationship' });
  await relationship.getByRole('combobox', { name: 'Relationship to Henry Otim', exact: true }).selectOption('child');
  await relationship.getByRole('combobox', { name: 'Find a relative', exact: true }).fill('E2E Family Child');
  await relationship.getByRole('option').filter({ hasText: created.id }).click();
  await relationship.getByRole('button', { name: 'Add relationship', exact: true }).click();
  await expect(relationship).not.toBeVisible();
  await page.locator('.family-panel').getByRole('button', { name: /E2E Family Child/ }).click();
  await expect(page.getByRole('heading', { name: 'E2E Family Child', exact: true })).toBeVisible();
  const parents = page.locator('.family-generation').filter({ has: page.getByRole('heading', { name: 'Parents', exact: true }) });
  await expect(parents.getByRole('button', { name: /Henry Otim/ })).toContainText('p001');
  await parents.getByRole('button', { name: /Henry Otim/ }).click();
  await page.getByRole('button', { name: /Add relationship/ }).click();
  await relationship.getByRole('combobox', { name: 'Relationship to Henry Otim', exact: true }).selectOption('child');
  await relationship.getByRole('combobox', { name: 'Find a relative', exact: true }).fill('Ruth Akello');
  await relationship.getByRole('option').filter({ hasText: 'p004' }).click();
  await relationship.getByRole('button', { name: 'Send family proposal', exact: true }).click();
  await expect(relationship).not.toBeVisible();
  await expect(page.locator('.family-panel').getByRole('button', { name: /E2E Family Child/ })).toBeVisible();
  await expect(page.locator('.family-panel').getByRole('button', { name: /Ruth Akello/ })).toHaveCount(0);
  await switchIdentity(page, 'a-basic');
  await navigate(page, 'Requests');
  const proposal = page.locator('.proposal-card').filter({ hasText: 'Ruth Akello' });
  await expect(proposal).toContainText('pending');
  await expect(proposal.locator('.proposal-details')).toContainText('Henry Otim is parent of Ruth Akello');
  await proposal.getByRole('button', { name: 'Approve proposal', exact: true }).click();
  await expect(proposal).not.toBeVisible();
  const family = await (await request.get('/api/family/p001', { headers: { 'x-actor-id': 'a-review' } })).json();
  expect(family.relationships).toContainEqual(expect.objectContaining({ type: 'parent', fromId: 'p001', toId: 'p004' }));
  await page.screenshot({ path: testInfo.outputPath('family-authority.png'), fullPage: true });
});

test('the administrator confirms complete reset and removes a newly created account and person', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Create account/ }).click();
  const accountDialog = page.getByRole('dialog', { name: 'Create a demo account' });
  await accountDialog.getByLabel('Display name').fill('E2E Reset Member');
  await accountDialog.getByLabel(/^Birth year/).fill('1990');
  const accountResponse = page.waitForResponse(response => response.url().endsWith('/api/accounts') && response.request().method() === 'POST');
  await accountDialog.getByRole('button', { name: 'Create account & switch' }).click();
  const account = await (await accountResponse).json() as { id: string };
  await expect(page.getByRole('combobox', { name: 'Demo identity' })).toHaveValue(account.id);
  await expect(page.locator('.overview-stats > div').filter({ hasText: 'People in the registry' }).locator('dd')).toHaveText('21');
  await switchIdentity(page, 'a-admin');
  await navigate(page, 'Demo administration');
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  const resetDialog = page.getByRole('dialog', { name: 'Reset Scenario demo' });
  const confirmation = resetDialog.getByLabel('Type RESET to confirm');
  await confirmation.fill('KEEP');
  expect(await confirmation.evaluate(input => (input as HTMLInputElement).checkValidity())).toBe(false);
  await expect(resetDialog).toContainText('This removes all experimental changes.');
  await confirmation.fill('RESET');
  await page.screenshot({ path: testInfo.outputPath('reset-confirmation.png'), fullPage: true });
  await resetDialog.getByRole('button', { name: 'Restore original baseline', exact: true }).click();
  await expect(resetDialog).not.toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Demo identity' }).locator(`option[value="${account.id}"]`)).toHaveCount(0);
  await navigate(page, 'Overview');
  await expect(page.locator('.overview-stats > div').filter({ hasText: 'People in the registry' }).locator('dd')).toHaveText('20');
  await navigate(page, 'People & families');
  await page.getByRole('searchbox', { name: 'Search people' }).fill('E2E Reset Member');
  await expect(page.locator('.person-card')).toHaveCount(0);
  await expect(page.getByText('No matching people. Try a different spelling or clear your filters.', { exact: true })).toBeVisible();
});
