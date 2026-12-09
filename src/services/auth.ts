/**
 * Authentication seam. Swap `authService` for a real provider (e.g. an SMS OTP
 * backend) without touching the screens: they only read `status`.
 *
 * LIMITATION (current build): no SMS provider is connected, so requestCode()
 * honestly reports 'unavailable' and the person continues with a session that
 * exists only on this device and is marked phoneVerified: false.
 */
export type CodeRequestResult = { status: 'sent'; resendAfterSec: number } | { status: 'unavailable' } | { status: 'error'; message: string };
export type VerifyResult = { ok: true } | { ok: false; reason: 'wrong_code' | 'expired' | 'unavailable' };

export interface AuthService {
  readonly providerName: string;
  requestCode(countryCode: string, phone: string): Promise<CodeRequestResult>;
  verifyCode(countryCode: string, phone: string, code: string): Promise<VerifyResult>;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const localAuthService: AuthService = {
  providerName: 'device-only',
  async requestCode() {
    await wait(700);
    return { status: 'unavailable' };
  },
  async verifyCode() {
    return { ok: false, reason: 'unavailable' };
  },
};

export const authService: AuthService = localAuthService;
