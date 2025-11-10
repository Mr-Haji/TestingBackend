import { collectionFilters } from "./collections";

const monthMs = 1000 * 60 * 60 * 24;

export function getDaysAgoDate(days: number) {
  return new Date(Date.now() - days * monthMs);
}

export async function logSummary() {
  console.log("Job Starting.", "Delete data from prod database to archive database\n");
  for (const [model, filters] of Object.entries(collectionFilters)) {
    console.log(`Model '${model}':`);
    filters.forEach(filter => console.log(`filter: ${JSON.stringify(filter)}`));
    console.log(`\n`);
    await wait(1000);
  }
  await wait(3000);
}

function wait(ms = 2000) {
  return new Promise((resolve, reject) => setTimeout(() => resolve(true), ms));
}
