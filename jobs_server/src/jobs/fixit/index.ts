import Run from "@models/Run";
import mongoose, { ClientSession } from "mongoose";

export const runFixit = async (data?: string) => {
  const job_name = "fixit";
  const trigger = "manual";
  let success = true;
  let session: ClientSession | undefined;
  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);
  try {
    switch (data) {
      case "one":
        await updateCycles();
        break;
      default:
        console.log(`unknown step ${data}`);
        break;
    }
  } catch (error: any) {
    console.log(error);
    console.log(`Error running job: ${job_name}`);
    success = false;
    logs = error.toString();
  } finally {
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
};

async function updateCycles() {
  console.log("START: update cycles");

  await mongoose.connection.db
    .collection("cycles")
    .updateMany({ "from.account": "warehouse", status: "paid" }, { $set: { payment_info: "autofilled" } });

  console.log("END: update update cycles");
}
