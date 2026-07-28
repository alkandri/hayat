import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('no serious a11y violations on main layout', async ({ page }) => {
  await page.goto('http://localhost:3000/');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze();
    
  const seriousViolations = results.violations.filter(v => 
    ['serious', 'critical'].includes(v.impact)
  );
  
  expect(seriousViolations).toEqual([]);
});
