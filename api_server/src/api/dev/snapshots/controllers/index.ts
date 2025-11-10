import { handler } from "@defs/request";
import { createSnapshot } from "../services/createSnapshot";
import HttpSuccess from "@linked/http/HttpSuccess";
import { getSnapshots } from "../services/getSnapshots";
import { restoreSnapshot } from "../services/restoreSnapshot";
import { ACCESS_COOKIE, SNAPSHOT_DIR } from "@config/linked/constants";
import { delSnapshot } from "../services/delSnapshot";
import { resetDatabase } from "../services/resetDatabase";
import { editSnapshot } from "../services/editSnapshot";
import { ensureFileExists } from "../utils";
import { getCookieOpts } from "../../../../config/utils/misc";

export const createSnapshotController: handler = async (req, res) => {
  req.purpose = "Create DB Snapshot";
  const data = req.body;
  data.file = req.file;

  const snapshot = await createSnapshot(data);

  const resp = new HttpSuccess({ data: snapshot }, req.purpose, 201);

  return res.status(resp.status).json(resp.payload);
};

export const editSnapshotController: handler = async (req, res) => {
  req.purpose = "Create DB Snapshot";
  const id = req.params.id;
  const data = req.body;

  const snapshot = await editSnapshot(id, data);

  const resp = new HttpSuccess({ data: snapshot }, req.purpose);

  return res.status(resp.status).json(resp.payload);
};

export const getSnapshotsController: handler = async (req, res) => {
  req.purpose = "Get Snapshots";

  const snapshots = await getSnapshots(req.qFilter, { ...req.qOptions, sort: { date_created: -1 } });

  const resp = new HttpSuccess({ data: snapshots }, req.purpose);

  return res.status(200).json(resp.payload);
};

export const getSnapshotController: handler = async (req, res) => {
  req.purpose = "Get Snapshot";

  const snapshots = await getSnapshots({ _id: req.params.id }, { limit: 1 });
  const snapshot = snapshots[0];

  const resp = new HttpSuccess({ data: snapshot }, req.purpose);

  return res.status(200).json(resp.payload);
};

export const restoreSnapshotController: handler = async (req, res) => {
  req.purpose = "Restore Snapshot";
  const data = req.body;

  res.setTimeout(1000 * 60 * 10);
  req.setTimeout(1000 * 60 * 10);
  const snapshot = await restoreSnapshot(data);

  const resp = new HttpSuccess({ data: snapshot }, req.purpose);

  return res.status(200).clearCookie(ACCESS_COOKIE, getCookieOpts()).json(resp.payload);
};

export const delSnapshotController: handler = async (req, res) => {
  req.purpose = "Delete Snapshot";
  const id = req.params.id;

  const snapshot = await delSnapshot(id);

  const resp = new HttpSuccess({ data: snapshot }, req.purpose);

  return res.status(200).json(resp.payload);
};

export const resetDatabaseController: handler = async (req, res) => {
  req.purpose = "Reset Database";

  res.setTimeout(1000 * 60 * 10);
  req.setTimeout(1000 * 60 * 10);

  const data = await resetDatabase();

  const resp = new HttpSuccess({ data: data }, req.purpose);

  return res.status(200).clearCookie(ACCESS_COOKIE, getCookieOpts()).json(resp.payload);
};

export const getSnapshotFileController: handler = async (req, res) => {
  req.purpose = "Get Snapshot File";
  const filename = req.params.filename;
  await ensureFileExists(filename);
  res.sendFile(`/${SNAPSHOT_DIR}/${filename}`);
};
