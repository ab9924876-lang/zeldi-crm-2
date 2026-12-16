// כניסה פשוטה עם סיסמה אחת (עסק קטן). ניתן להחליף בהמשך ל-NextAuth / Clerk.
export const AUTH_COOKIE = "zeldi_session";

export async function sessionToken() {
  const data = new TextEncoder().encode(`${process.env.ADMIN_PASSWORD}:${process.env.AUTH_SECRET}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
