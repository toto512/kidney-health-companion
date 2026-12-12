// Web build: the web widget lives in Captcha.tsx. These are inert stand-ins so the shared file compiles; the phone version is NativeTurnstile.native.tsx.
export function NativeTurnstile(_props: { sitekey: string; onToken: (t: string | null) => void }) { return null; }
export function nativeToken(): string | undefined { return undefined; }
export function nativeReset(): void { /* nothing on web */ }
