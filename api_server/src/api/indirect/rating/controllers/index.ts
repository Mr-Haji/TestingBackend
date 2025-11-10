import { handler } from "@defs/request";
import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import { updateRating } from "../services";

export const updateRatingController: handler = async (req, res) => {
    req.purpose = "Update Rating";
    const id = req.params.id;
    const data = req.body;
    const user = ensureUser(req.user);
    const document = await updateRating(id, data, user);
    const resp = new HttpSuccess({ data: id }, req.purpose, 202);
    res.status(resp.status).json(resp.payload);
};
