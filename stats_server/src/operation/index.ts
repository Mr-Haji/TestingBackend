async function generateClientsMonthlyStats() {
  console.log(`pregenerating client monthly stats`);
}

async function generateAdminsMonthlyStats() {
  console.log("pregenerating admin monthly stats");
}

export async function executeOperation() {
  await generateClientsMonthlyStats();
  await generateAdminsMonthlyStats();
}
