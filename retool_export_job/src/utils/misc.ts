const dayMs = 1000 * 60 * 60 * 24;

export function getDaysAgoDate(days: number) {
  return new Date(Date.now() - days * dayMs);
}

export async function logSummary() {
  console.log("Job Starting.", "Copying data to other database.\n");
  await wait(3000);
}

function wait(ms = 2000) {
  return new Promise((resolve, reject) => setTimeout(() => resolve(true), ms));
}

export const Mount_Path = "/mnt";
