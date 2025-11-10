import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { getPackagingTypes } from "../services/getPackagingTypes";

export const getPackagingTypesController: handler = async (req, res) => {
  req.purpose = "Get Packaging Types";
  const user = ensureUser(req.user);

  const packaging_types = await getPackagingTypes(user, req.query["target_city"] as string);

  const resp = new HttpSuccess({ data: packaging_types }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
