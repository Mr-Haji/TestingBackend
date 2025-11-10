import { startupTasks } from "@config/utils/startup";

async function main() {
  await startupTasks();
  const { app } = await import("./api/app");
  const { PORT } = await import("@config/linked/constants");
  const { startupLogs } = await import("@config/linked/utils");
  const { listenEffects } = await import("./effects");
  await listenEffects();
  app.listen(PORT);
  startupLogs();
}

main().catch(console.error);
