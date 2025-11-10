import ClientError from "@config/linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Order from "@models/Order";

export const updateOrderRating = async (
    id: string,
    data: any,
    user: reqUser,
): Promise<any> => {
    const order = await Order.findOne({ _id: id });
    if (!order) {
        throw new ClientError(`Order ${id} not found`, `Order ${id} non trouvée`);
    }
    const { rateType, rating } = data;
    if (!order.rating) {
        order.rating = {};
    }

    if (rateType == "support")
        order.rating.support = rating;

    if (rateType == "order")
        order.rating.order = rating;
    
    await order.save();
    return order;
}