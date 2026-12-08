import test, { expect } from '@playwright/test';
import { getIntervalFromDoyRange } from '../../src/utilities/time.js';
import { PanelNames } from '../fixtures/Plan.js';
import { setupTest, teardownTest, type FullSetupResult } from '../utilities/api.js';

/**
 * Verifies that activity directives copied from one plan can be pasted into a plan that does not
 * have any activity directives yet, from both the timeline and the activity directives table.
 */

let setup: FullSetupResult;

const ACTIVITY_TYPE = 'GrowBanana';
const PLAN_START = '2022-001T00:00:00';
const PLAN_END = '2022-006T00:00:00';

const emptyPlanIds: number[] = [];

test.beforeAll(async ({ browser }) => {
  // Plan is created (not disabled), so this resolves to a FullSetupResult at runtime; the options
  // overload widens the return type, so narrow it back here.
  setup = (await setupTest(browser, { planEndTime: PLAN_END, planStartTime: PLAN_START })) as FullSetupResult;
  await setup.context.grantPermissions(['clipboard-read', 'clipboard-write']);

  // The activity directive to copy out of the source plan
  await setup.api.createActivityDirective({
    anchor_id: null,
    anchored_to_start: true,
    arguments: { quantity: 1 },
    metadata: {},
    name: ACTIVITY_TYPE,
    plan_id: setup.planId,
    start_offset: '24:00:00',
    type: ACTIVITY_TYPE,
  });
});

test.afterAll(async () => {
  for (const emptyPlanId of emptyPlanIds) {
    try {
      await setup.api.deletePlan(emptyPlanId);
    } catch {
      // Ignore cleanup errors
    }
  }
  await teardownTest(setup);
});

async function showActivityDirectivesTable() {
  if (!(await setup.plan.panelActivityDirectivesTable.isVisible())) {
    await setup.plan.showPanel(PanelNames.ACTIVITY_DIRECTIVES_TABLE);
  }
}

async function copyActivityDirectiveFromSourcePlan() {
  await setup.plan.goto();
  await showActivityDirectivesTable();
  await setup.plan.panelActivityDirectivesTable
    .getByRole('row', { name: ACTIVITY_TYPE })
    .first()
    .click({ button: 'right' });
  await setup.page.getByRole('menuitem', { name: 'Copy 1 Activity Directive' }).click();
  await setup.plan.waitForToast('Copied 1 Activity Directive');
}

async function gotoNewEmptyPlan() {
  const { id } = await setup.api.createPlan({
    duration: getIntervalFromDoyRange(PLAN_START, PLAN_END),
    model_id: setup.modelId,
    name: `${setup.planName}-empty-${emptyPlanIds.length + 1}`,
    start_time: PLAN_START,
  });
  emptyPlanIds.push(id);

  await setup.plan.goto(String(id));
  await showActivityDirectivesTable();
  await expect(setup.plan.panelActivityDirectivesTable.getByRole('gridcell')).toHaveCount(0);
}

test.describe.serial('Plan Activities Copy and Paste', () => {
  test('Pasting activity directives into a plan with no activity directives via. the timeline', async () => {
    await copyActivityDirectiveFromSourcePlan();
    await gotoNewEmptyPlan();

    await setup.page
      .locator('.timeline')
      .getByRole('listitem')
      .filter({ hasText: 'Activities by Type' })
      .first()
      .locator('.overlay')
      .click({ button: 'right' });
    await setup.page.getByRole('menuitem', { name: 'Paste 1 Activity Directive At Time' }).click();

    await setup.plan.waitForToast('Pasted 1 Activity Directive');
    await expect(
      setup.plan.panelActivityDirectivesTable.getByRole('row', { name: ACTIVITY_TYPE }).first(),
    ).toBeVisible();
  });

  test('Pasting activity directives into a plan with no activity directives via. the activity directives table', async () => {
    await copyActivityDirectiveFromSourcePlan();
    await gotoNewEmptyPlan();

    await setup.plan.panelActivityDirectivesTable.locator('.ag-body-viewport').click({ button: 'right' });
    await setup.page.getByRole('menuitem', { exact: true, name: 'Paste 1 Activity Directive' }).click();

    await setup.plan.waitForToast('Pasted 1 Activity Directive');
    await expect(
      setup.plan.panelActivityDirectivesTable.getByRole('row', { name: ACTIVITY_TYPE }).first(),
    ).toBeVisible();
  });
});
