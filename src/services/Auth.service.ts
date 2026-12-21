import {
  type APIResponse,
  APIService,
  type AuthDeleteAccountOutput,
  type AuthValidateUserOutput
} from '@aneuhold/core-ts-api-lib';
import { ProjectName } from '@aneuhold/core-ts-db-lib';
import demoModeService from '#services/DemoModeService/DemoMode.service.svelte.ts';
import googleAuthService from '#services/GoogleAuth.service.ts';
import LoggingService from '#services/LoggingService/Logging.service.ts';
import WorkoutAPIService from '#services/WorkoutAPIService/WorkoutAPI.service.ts';
import WorkoutHydrationService from '#services/WorkoutHydration.service.ts';
import { currentUser } from '#stores/local/currentUser/currentUser.ts';
import { LoginState, loginState } from '#stores/session/loginState.ts';
import LocalData from '#util/LocalData/LocalData.ts';

/**
 * Auth orchestration singleton. Centralizes login (Google + password),
 * logout, and account deletion so every entry point shares the same
 * teardown path. UI components stay UI-only and surface errors from the
 * returned `APIResponse`.
 */
class AuthService {
  readonly #log = LoggingService.createLogger('AuthService');

  /**
   * Validates a Google ID token and applies the result. Returns the raw
   * response so callers can render their own error UI.
   *
   * @param idToken - The Google-issued ID token JWT.
   */
  async loginWithGoogle(idToken: string): Promise<APIResponse<AuthValidateUserOutput>> {
    loginState.set(LoginState.ProcessingCredentials);
    const response = await APIService.validateUser({
      googleCredentialToken: idToken,
      project: ProjectName.Workout
    });
    await this.#applyLoginResult(response);
    return response;
  }

  /**
   * Validates a username/password pair and applies the result. Stores the
   * username and password on the current user so subsequent app launches can
   * prefill the form.
   *
   * @param userName - The username to log in as.
   * @param userPassword - The password to validate.
   */
  async loginWithPassword(
    userName: string,
    userPassword: string
  ): Promise<APIResponse<AuthValidateUserOutput>> {
    currentUser.update((user) => ({ ...user, username: userName, password: userPassword }));
    loginState.set(LoginState.ProcessingCredentials);
    const response = await APIService.validateUser({
      userName,
      password: userPassword,
      project: ProjectName.Workout
    });
    await this.#applyLoginResult(response);
    return response;
  }

  /**
   * Logs out the current user. Network teardown is best-effort — local
   * session is cleared regardless so the user always lands on the login
   * screen.
   */
  async logout(): Promise<void> {
    try {
      await APIService.logout();
    } catch (error) {
      this.#log.warn('APIService.logout failed; continuing local teardown', error);
    }
    await this.#clearLocalSession();
  }

  /**
   * Permanently deletes the authenticated user and every per-user document
   * tied to them, then clears the local session. Returns the response so
   * the caller can render an error if the API call failed.
   */
  async deleteAccount(): Promise<APIResponse<AuthDeleteAccountOutput>> {
    const response = await APIService.deleteAccount();
    if (response.success) {
      await this.#clearLocalSession();
    }
    return response;
  }

  /**
   * Persists tokens, hydrates user state, kicks off a refresh on success. On failure, drops back to `LoggedOut` so the login
   * UI can surface its own error.
   *
   * @param response - The response from `APIService.validateUser`.
   */
  async #applyLoginResult(response: APIResponse<AuthValidateUserOutput>): Promise<void> {
    if (response.success && response.data.userInfo) {
      const { user } = response.data.userInfo;
      const { accessToken, refreshTokenString } = response.data;

      if (accessToken) {
        APIService.setAccessToken(accessToken);
      }
      if (refreshTokenString) {
        APIService.setRefreshTokenString(refreshTokenString);
      }

      // A different user must not inherit the previous user's queued changes
      // or cached documents.
      if (user._id !== currentUser.get().userId) {
        WorkoutAPIService.reset();
        WorkoutHydrationService.clearDocumentMaps();
        await LocalData.clearWorkoutDocuments();
      }

      currentUser.update((storedUser) => ({
        ...storedUser,
        userId: user._id,
        username: user.userName,
        accessToken: accessToken ?? null,
        refreshTokenString: refreshTokenString ?? null
      }));
      WorkoutAPIService.refreshData();
      loginState.set(LoginState.LoggedIn);
    } else if (!response.success) {
      loginState.set(LoginState.LoggedOut);
    } else {
      // Only the field names, since the payload carries the access and refresh tokens.
      this.#log.error('Unexpected response from validateUser', Object.keys(response.data));
    }
  }

  /**
   * Tears down local session state so the app returns to the login screen.
   * Google sign-out is best-effort, and failure does not block local cleanup.
   * A demo holds everything in session storage, so leaving the demo takes the
   * place of the teardown.
   */
  async #clearLocalSession(): Promise<void> {
    if (demoModeService.isEnabled) {
      demoModeService.exit();
      return;
    }
    currentUser.clear();
    WorkoutAPIService.reset();
    WorkoutHydrationService.clearDocumentMaps();
    await LocalData.clearWorkoutDocuments();
    loginState.set(LoginState.LoggedOut);
    await googleAuthService.logout();
  }
}

const authService = new AuthService();
export default authService;
