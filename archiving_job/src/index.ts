import { freeSrc, moveSrcToDest } from "./utils/collections";
import { logSummary } from "./utils/misc";
import { closingTasks, startupTasks } from "./utils/startup";

async function main() {
  await startupTasks();
  await logSummary();

  const movedData = await moveSrcToDest();
  const deletedCount = await freeSrc(movedData);

  console.log(`Freed ${deletedCount} documents from database...`);

  await closingTasks();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
