import { prisma } from "./db";

export const SETTING_DEFAULTS = {
  payment_instructions:
    "ניתן להסדיר בביט / פייבוקס למספר 055-6896770\nאו בהעברה בנקאית:\nבנק ___ | סניף ___ | חשבון ___\nע\"ש זלדי",
  default_client_notes:
    "• שטח פנוי ומישורי לפריסת הציוד\n• נקודת חשמל במרחק עד 20 מטר\n• מישהו מטעמכם שיקבל אותנו בהגעה",
  signature: "זלדי – ככה עושים שמח ⭐",
} as const;
export type SettingKey = keyof typeof SETTING_DEFAULTS;

export async function getSettings(): Promise<Record<SettingKey, string>> {
  const rows = await prisma.setting.findMany();
  const out = { ...SETTING_DEFAULTS } as Record<SettingKey, string>;
  for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
  return out;
}
