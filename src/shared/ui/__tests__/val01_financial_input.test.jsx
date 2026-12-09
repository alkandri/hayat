// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React, { useState, act } from 'react';
import { createRoot } from 'react-dom/client';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;
let committed;

function Harness({ initial, allowNegative }) {
  const [value, setValue] = useState(initial);
  return (
    <FinancialNumberInput
      aria-label="amount"
      value={value}
      allowNegative={allowNegative}
      onChange={(e) => {
        committed.push(e.target.value);
        setValue(e.target.value === '' ? '' : Number(e.target.value));
      }}
    />
  );
}

const input = () => container.querySelector('input');
const setNative = (el, v) => {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
async function typeChars(text) {
  for (const ch of text) {
    await act(async () => setNative(input(), input().value + ch));
  }
}

beforeEach(() => {
  committed = [];
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

async function mount(props) {
  await act(async () => root.render(<Harness {...props} />));
  await act(async () => input().focus());
}
async function blur() {
  await act(async () => input().blur());
}

describe('VAL-01: rejected input is never saved in altered form', () => {
  it('"-100" in a non-negative field commits nothing and keeps the previous value', async () => {
    await mount({ initial: 250 });
    await act(async () => setNative(input(), ''));
    await typeChars('-100');
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(committed).not.toContain('100');
    await blur();
    expect(committed[committed.length - 1]).toBe('250');
    expect(committed).not.toContain('100');
  });

  it('"1e6" never becomes 16', async () => {
    await mount({ initial: '' });
    await typeChars('1e6');
    expect(committed).not.toContain('16');
    await blur();
    expect(committed[committed.length - 1]).toBe('');
  });

  it('a valid number still saves normally', async () => {
    await mount({ initial: '' });
    await typeChars('150.75');
    await blur();
    expect(committed[committed.length - 1]).toBe('150.75');
    expect(input().getAttribute('aria-invalid')).toBe('false');
  });

  it('fields that allow negatives still accept them', async () => {
    await mount({ initial: '', allowNegative: true });
    await typeChars('-50');
    await blur();
    expect(committed[committed.length - 1]).toBe('-50');
  });
});
