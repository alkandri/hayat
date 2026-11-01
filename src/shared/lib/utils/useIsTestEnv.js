import { useEffect, useSyncExternalStore } from 'react';

export function isBuildTimeTestEnv() {
  return (
    process.env.NEXT_PUBLIC_TEST_ENV === 'true' ||
    process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview'
  );
}

export function detectClientTestEnv() {
  if (isBuildTimeTestEnv()) return true;
  if (typeof window === 'undefined') return false;

  try {
    const params = new URLSearchParams(window.location?.search || '');
    if (params.get('qa') === '0' || params.get('test_env') === '0') {
      window.sessionStorage?.removeItem('hayat_qa_mode');
      return false;
    }
    if (
      params.get('qa') === '1' ||
      params.get('test') === '1' ||
      params.get('test_env') === '1'
    ) {
      window.sessionStorage?.setItem('hayat_qa_mode', '1');
      return true;
    }
    if (window.sessionStorage?.getItem('hayat_qa_mode') === '1') {
      return true;
    }
  } catch {
    // Ignore storage access errors
  }

  const host = (window.location?.hostname || '').toLowerCase();
  if (!host) return false;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('-git-') ||
    host.startsWith('qa.') ||
    host.startsWith('qa-') ||
    host.startsWith('test.') ||
    host.startsWith('test-') ||
    host.startsWith('staging.') ||
    host.startsWith('staging-') ||
    host.startsWith('preview.') ||
    host.startsWith('preview-')
  ) {
    return true;
  }

  return false;
}

const subscribeNoop = () => () => {};

export function useIsTestEnv() {
  const isTestEnv = useSyncExternalStore(
    subscribeNoop,
    detectClientTestEnv,
    isBuildTimeTestEnv
  );

  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      if (isTestEnv) {
        document.documentElement.setAttribute('data-test-env', 'true');
      } else {
        document.documentElement.removeAttribute('data-test-env');
      }
    }
  }, [isTestEnv]);

  return isTestEnv;
}
