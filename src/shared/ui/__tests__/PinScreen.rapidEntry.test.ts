import { describe, it, expect, vi } from "vitest";
import { createRapidSafePinController } from "../PinScreen";

describe("PinScreen Rapid Digit Entry Guardrail (O3)", () => {
  it("accepts a 4-digit PIN entered in zero-millisecond rapid succession without false rejection", async () => {
    const isMatch = vi.fn(async (pin: string) => {
      await new Promise((r) => setTimeout(r, 15));
      return pin === "7392";
    });
    const onUnlock = vi.fn();
    const errors: boolean[] = [];

    const pad = createRapidSafePinController({
      hasKnownLength: true,
      expectedLength: 4,
      isMatch,
      onPinChange: () => {},
      onErrorChange: (err: boolean) => errors.push(err),
      onUnlock,
      onFailedAttempt: vi.fn(),
      unlockDelayMs: 0,
      resetDelayMs: 0,
    });

    // Click all 4 digits synchronously with zero pause
    pad.pressDigit("7");
    pad.pressDigit("3");
    pad.pressDigit("9");
    pad.pressDigit("2");

    expect(pad.getPin()).toBe("7392");
    await new Promise((r) => setTimeout(r, 40));

    expect(isMatch).toHaveBeenCalledTimes(1);
    expect(isMatch).toHaveBeenCalledWith("7392");
    expect(onUnlock).toHaveBeenCalledTimes(1);
    expect(errors).not.toContain(true);
  });

  it("ignores stale async non-match from 4th digit when user rapidly completes a 5-digit PIN", async () => {
    const isMatch = vi.fn(async (pin: string) => {
      await new Promise((r) => setTimeout(r, 20));
      return pin === "54321";
    });
    const onUnlock = vi.fn();
    const onFailedAttempt = vi.fn();
    let latestError = false;

    const pad = createRapidSafePinController({
      hasKnownLength: false, // legacy unknown length (4..6)
      expectedLength: 4,
      isMatch,
      onPinChange: () => {},
      onErrorChange: (err: boolean) => {
        latestError = err;
      },
      onUnlock,
      onFailedAttempt,
      unlockDelayMs: 0,
      resetDelayMs: 0,
    });

    pad.pressDigit("5");
    pad.pressDigit("4");
    pad.pressDigit("3");
    pad.pressDigit("2");
    // Allow microtask to fire 4-digit check, then immediately press 5th digit while 4-digit check is still in-flight
    await Promise.resolve();
    pad.pressDigit("1");

    await new Promise((r) => setTimeout(r, 50));

    expect(onUnlock).toHaveBeenCalledTimes(1);
    expect(onFailedAttempt).not.toHaveBeenCalled();
    expect(latestError).toBe(false);
  });
});
