import { reqUser } from "@defs/request";
import { ClientSession, startSession } from "mongoose";
import { validateEditMass } from "../validation/edit";
import { editCycle } from "./editCycle";

export const editMass = async (data: any, user: reqUser) => {
  const fields = await validateEditMass(data);

  let succeeded = 0;
  let failed = 0;

  for (const _id of fields.cycle_ids) {
    let session = await startSession();
    session.startTransaction();
    try {
      await editCycle(_id, { status: fields.status }, user, session);
      await session.commitTransaction();
      succeeded++;
    } catch (err) {
      session.abortTransaction();
      console.log(err, `failed to bulk mark cycle ${_id} as ${fields.status}`);
      failed++;
    } finally {
      session.endSession();
    }
  }

  return { succeeded, failed };
};
