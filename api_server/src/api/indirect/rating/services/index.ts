import ClientError from "@config/linked/errors/ClientError";
import { reqUser } from "@defs/request";
import { getDocument } from "../utils";

export const updateRating = async (
    id: string,
    data: any,
    user: reqUser,
): Promise<any> => {
    const { document } = await getDocument(id);
    if (!document) {
        throw new ClientError(`Document not found`, `Document introuvable`);
    }
    const { rateType, rating } = data;
    if (!document.rating) {
        document.rating = {};
    }

    if (rateType == "support")
        document.rating.support = rating;

    if (rateType == "order" && "order" in document.rating)
        document.rating.order = rating;

    if (rateType == "pickup" && "pickup" in document.rating)
        document.rating.pickup = rating;

    await document.save();
    return document;
}