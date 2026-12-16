// הרצת האוטומציות מהטרמינל / מ-crontab בשרת:  npm run cron
// דוגמה ל-crontab (כל 15 דקות):  */15 * * * * cd /srv/zeldi-crm && npm run cron >> cron.log 2>&1
import { runAutomations } from "../src/lib/automations";
import { prisma } from "../src/lib/db";

runAutomations()
  .then((r) => console.log(JSON.stringify(r, null, 2)))
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
