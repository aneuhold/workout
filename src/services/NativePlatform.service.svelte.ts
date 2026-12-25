import { App } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { mode } from 'mode-watcher';

/**
 * Bootstraps native-only UI lifecycle plugins (splash screen, status bar,
 * hardware back button). No-ops on web. Future phone-only behaviors with no
 * web equivalent (iOS included) belong here behind the same `isNativePlatform`
 * gate, with platform-specific branching only when iOS and Android genuinely
 * differ.
 */
class NativePlatformService {
  // Match `--color-sidebar` from global.css (TopBar's `bg-sidebar`).
  static readonly #statusBarBackgroundLight = '#fafafa';
  static readonly #statusBarBackgroundDark = '#18181b';

  #initialized = false;

  /**
   * Wires up native lifecycle plugins. Call once from the root layout's
   * onMount. Safe to call multiple times — only the first call has effect.
   */
  init(): void {
    if (this.#initialized) return;
    this.#initialized = true;
    if (!Capacitor.isNativePlatform()) return;

    $effect.root(() => {
      $effect(() => {
        const isDark = mode.current === 'dark';
        StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
        // Also covers the navigation bar icons, which StatusBar doesn't
        SystemBars.setStyle({ style: isDark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
        // Only applies on Android 14 and older. Newer versions show the page behind the status bar
        // which is handled by CSS in body::before.
        // Link to docs: https://capacitorjs.com/docs/apis/status-bar#android-16-behavior-change
        StatusBar.setBackgroundColor({
          color: isDark
            ? NativePlatformService.#statusBarBackgroundDark
            : NativePlatformService.#statusBarBackgroundLight
        });
      });
    });

    App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        void App.exitApp();
      }
    });

    void SplashScreen.hide();
  }
}

const nativePlatformService = new NativePlatformService();
export default nativePlatformService;
