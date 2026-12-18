import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const SCRIPT_PATH = path.resolve(process.cwd(), 'public/token-guard.js');
const GUARD_SOURCE = readFileSync(SCRIPT_PATH, 'utf8');

function runTokenGuard(initialHref: string) {
  let currentUrl = new URL(initialHref);
  const replacedUrls: string[] = [];

  const mockWindow: Record<string, unknown> = {
    location: {
      get href() {
        return currentUrl.href;
      },
    },
    history: {
      state: { idx: 0 },
      replaceState(_state: unknown, _title: string, url: string) {
        currentUrl = new URL(url, currentUrl.origin);
        replacedUrls.push(url);
      },
    },
  };

  const sandbox = {
    window: mockWindow,
    URL,
  };

  vm.runInNewContext(GUARD_SOURCE, sandbox);

  const consume = mockWindow.__cpConsumeCheckoutToken as (() => string | null) | undefined;
  return {
    mockWindow,
    replacedUrls,
    getHref: () => currentUrl.href,
    consume,
  };
}

describe('public/token-guard.js', () => {
  it('strips a valid customer_session_token, exposes no enumerable property, and returns it once', () => {
    const validToken = ['polar', 'cst', 'testfixture00000001'].join('_');
    const res = runTokenGuard(
      `https://chatparser.online/thanks?customer_session_token=${validToken}&foo=bar#done`,
    );

    expect(res.replacedUrls).toEqual(['/thanks?foo=bar#done']);
    expect(res.getHref()).toBe('https://chatparser.online/thanks?foo=bar#done');

    // Token must not be leaked as a readable/enumerable property on window.
    expect(Object.keys(res.mockWindow)).not.toContain('__cpConsumeCheckoutToken');
    expect(Object.values(res.mockWindow)).not.toContain(validToken);

    expect(typeof res.consume).toBe('function');
    expect(res.consume!()).toBe(validToken);
    expect(res.consume!()).toBeNull();
  });

  it('strips an invalid-format customer_session_token too and returns null', () => {
    const res = runTokenGuard(
      'https://chatparser.online/thanks?customer_session_token=not_a_polar_token_123',
    );

    expect(res.replacedUrls).toEqual(['/thanks']);
    expect(res.getHref()).toBe('https://chatparser.online/thanks');
    expect(res.consume!()).toBeNull();
    expect(res.consume!()).toBeNull();
  });
});
