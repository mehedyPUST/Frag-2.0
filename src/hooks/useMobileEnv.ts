import { useEffect, useState } from 'react';

export interface MobileEnv {
  isTouchDevice: boolean;
  isCompactViewport: boolean;
  useMobileHud: boolean;
  isPortraitPhone: boolean;
  isLandscapeMobile: boolean;
  isFullscreen: boolean;
}

function readMobileEnv(): MobileEnv {
  if (typeof window === 'undefined') {
    return {
      isTouchDevice: false,
      isCompactViewport: false,
      useMobileHud: false,
      isPortraitPhone: false,
      isLandscapeMobile: false,
      isFullscreen: false,
    };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = coarse || navigator.maxTouchPoints > 0;
  const isCompactViewport = w < 1024 || h <= 520;
  const isPortraitPhone = h > w && w < 820;
  const isLandscapeMobile = w > h && h <= 520;
  const useMobileHud = isCompactViewport || (hasTouch && Math.min(w, h) <= 600);
  const isFullscreen = Boolean(document.fullscreenElement);

  return {
    isTouchDevice: hasTouch,
    isCompactViewport,
    useMobileHud,
    isPortraitPhone,
    isLandscapeMobile,
    isFullscreen,
  };
}

export function useMobileEnv(): MobileEnv {
  const [env, setEnv] = useState<MobileEnv>(() => readMobileEnv());

  useEffect(() => {
    const update = () => setEnv(readMobileEnv());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    document.addEventListener('fullscreenchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      document.removeEventListener('fullscreenchange', update);
    };
  }, []);

  return env;
}

/**
 * Safely requests fullscreen + landscape orientation lock (must be called from a user gesture).
 * Gracefully no-ops inside browsers/iframes that disallow fullscreen or orientation locking.
 */
export async function requestLandscapeFullscreen(): Promise<void> {
  try {
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement) {
      if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      }
    }
  } catch {
    // Ignore fullscreen denials (e.g. iframe policy or iOS Safari)
  }

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (mode: 'landscape' | 'portrait' | 'any') => Promise<void>;
    };
    if (orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // Ignore orientation lock denials (desktop browsers or iOS Safari)
  }
}

export async function toggleFullscreenLandscape(): Promise<void> {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
  } catch {
    // fall through
  }
  await requestLandscapeFullscreen();
}
