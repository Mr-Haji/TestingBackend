import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import { getReferrals } from "../services/getReferrals";
import { getStats } from "../services/getStats";

export const getReferralsController: handler = async (req, res) => {
  req.purpose = "Get Referral Clients";
  const user = ensureUser(req.user);

  const referrals = await getReferrals(user);

  const resp = new HttpSuccess({ data: referrals }, req.purpose);

  res.json(resp.payload);
};

export const getRefereeStatsController: handler = async (req, res) => {
  req.purpose = "Get Referral Statistics";
  const user = ensureUser(req.user);

  const stats = await getStats(user);

  const resp = new HttpSuccess({ data: stats }, req.purpose);

  res.json(resp.payload);
};
