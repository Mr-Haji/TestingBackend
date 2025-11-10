import { startupTasks } from "@config/utils/startup";

async function main() {
  await startupTasks();
  const { default: ioServer, startWatching } = await import("./ws/io");
  const { PORT } = await import("@config/linked/constants");
  const { startupLogs } = await import("@config/linked/utils");
  startWatching();
  ioServer.listen(PORT);
  startupLogs();
}

main().catch(console.error);
