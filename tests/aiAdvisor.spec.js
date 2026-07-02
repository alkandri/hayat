import { test, expect } from '@playwright/test';
import { GEMINI_KEY } from '../src/config/constants';

test.describe('BUG-AI-02: Gemini API Key Propagation', () => {
  test('AI Advisor receives the API key saved in Settings', async ({ page }) => {
    // Inject initial data to bypass login and start in English
    await page.evaluate(() => {
      localStorage.setItem('finance_app_lang', '"en"');
      localStorage.setItem('hayat_finance_data', JSON.stringify({
        settings: { firstName: 'Sara', currencySymbol: 'KWD' }
      }));
    });

    // 1. Navigate to Settings page
    await page.goto('/#/settings');

    // 2. Enter a mock Gemini API key
    await page.getByPlaceholder('AIzaSy...').fill('mock_api_key_for_testing');
    
    // 3. Save Settings
    await page.getByText('Save Profile').click();
    
    // Wait for the success toast or a brief moment to ensure save is processed
    await page.waitForTimeout(500);

    // 4. Navigate back to a page where AI Advisor is present (e.g. Dashboard)
    await page.goto('/#/');

    // 5. Submit a message to the AI Advisor
    const chatInput = page.getByPlaceholder('Ask Smart Copilot anything...');
    await chatInput.fill('Hello AI');
    await chatInput.press('Enter');

    // 6. Assert that the "disconnected" warning does NOT appear
    const disconnectedWarning = page.getByText('I am currently disconnected from the Gemini engine.');
    await expect(disconnectedWarning).not.toBeVisible({ timeout: 2000 });
  });
});
