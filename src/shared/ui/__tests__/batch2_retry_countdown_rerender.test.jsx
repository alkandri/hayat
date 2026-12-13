/* @vitest-environment jsdom */
import { describe, it, expect, vi, afterEach } from 'vitest';
import React, { act, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

// Batch 2 / 2.3 (M-09): the countdown keeps ticking once per second while its parent re-renders
// (the sign-in form re-renders and passes a new onDone each time).
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root, host;
afterEach(async () => { vi.useRealTimers(); if (root) await act(async () => root.unmount()); host?.remove(); root = null; });

describe('2.3 RetryCountdown under parent re-renders', () => {
  it('counts 2:05 -> 2:02 over 3 s while the parent re-renders every 400 ms', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const { default: RetryCountdown } = await import('@/shared/ui/RetryCountdown');
    function Parent() {
      const [n, setN] = useState(0);
      useEffect(() => { const t = setInterval(() => setN((x) => x + 1), 400); return () => clearInterval(t); }, []);
      return <div data-renders={n}><RetryCountdown seconds={125} isEn onDone={() => {}} /></div>;
    }
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
    await act(async () => root.render(<Parent />));
    expect(host.textContent).toMatch(/2:05/);
    for (let i = 0; i < 30; i++) await act(async () => { vi.advanceTimersByTime(100); });
    expect(host.textContent, 'after 3 s of parent re-renders').toMatch(/2:02/);
  });
});
