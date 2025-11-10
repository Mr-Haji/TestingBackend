import { handler } from "../../../../config/linked/types/request";
import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import { getDashboardStatistics } from "../services/getDashboardStatistics";

export const getDashboardStatisticsController: handler = async (req, res) => {
  req.purpose = "Get Dashboard Statitics";
  const user = ensureUser(req.user);
  const filter = req.qFilter!;

  const statistics = await getDashboardStatistics(filter, user);

  const resp = new HttpSuccess({ data: statistics }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
