/**
 * Deteksi perangkat iOS (iPhone / iPad / iPod) agar optimasi khusus iOS
 * tidak memengaruhi Windows, macOS desktop, maupun Android.
 */
export function isIOSUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return false;
  return /iPhone|iPad|iPod/i.test(ua);
}

export function isIOSClient(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  // iPadOS Safari modern melaporkan MacIntel dengan layar sentuh multi-touch
  if (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return true;
  return false;
}
