import HttpSuccess from "@config/linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import { getRuns } from "../services/getRuns";
import { triggerRun } from "../services/triggerRun";

export const getRunsController: handler = async (req, res) => {
  req.purpose = "Get Job Runs";
  const runs = await getRuns(req.qFilter, req.qOptions);
  const resp = new HttpSuccess({ data: runs }, req.purpose);
  return res.json(resp.payload);
};

export const getRunController: handler = async (req, res) => {
  req.purpose = "Get Job Run";
  const id = req.params.id;
  const runs = await getRuns({ ...req.qFilter, _id: id }, req.qOptions);
  const resp = new HttpSuccess({ data: runs }, req.purpose);
  return res.json(resp.payload);
};

export const triggerRunController: handler = async (req, res) => {
  req.purpose = "Trigger Run";
  const job_name = req.params.job_name;
  const user = ensureUser(req.user);
  const run = await triggerRun(job_name as string, user, req.query);
  const resp = new HttpSuccess({ data: run }, req.purpose);
  res.json(resp.payload);
};
