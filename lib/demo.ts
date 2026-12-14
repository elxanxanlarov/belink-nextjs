/**
 * Müştəri gözü ilə addım-addım nümunələr: /hediyye/numune və /qeydiyyat/numune.
 * Yalnız nümunə məlumatdır: giriş tələb olunmur, bazaya heç nə yazılmır.
 */
export interface DemoStep {
  id: string;
  label: string;
  hint: string;
}

/** İçəridəki ekran hansı addımda olduğunu çərçivəyə bildirir: `{ type, step, promo }`. */
export const DEMO_MESSAGE = "belink-demo-step";

export function postDemoStep(step: string, promo: boolean) {
  if (window.parent !== window) window.parent.postMessage({ type: DEMO_MESSAGE, step, promo }, window.location.origin);
}
