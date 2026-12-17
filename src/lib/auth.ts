// כניסה פשוטה עם סיסמה אחת (עסק קטן). ניתן להחליף בהמשך ל-NextAuth / Clerk.
export const AUTH_COOKIE = "zeldi_session";

export async function sessionToken() {
  // אם לא הוגדר AUTH_SECRET, משתמשים בכתובת מסד הנתונים (סוד שקיים רק בשרת) כדי שלא יהיה צריך להקליד עוד קוד
  const secret = process.env.AUTH_SECRET || process.env.DATABASE_URL || "";
  const data = new TextEncoder().encode(`${process.env.ADMIN_PASSWORD}:${secret}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
