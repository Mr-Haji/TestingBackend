import { ClientSession } from "mongoose";
import Cycle from "../../../../config/linked/models/Cycle";
import Order from "../../../../config/linked/models/Order";
import Pickup from "../../../../config/linked/models/Pickup";
import Transfer from "../../../../config/linked/models/Transfer";

export const updateDocumentsPackChange = async (from_pack: string, to_pack: string, session: ClientSession) => {
  {
    const { n, nModified, ok } = await Order.updateMany(
      { "client.pack": from_pack, $nor: [{ status: "fulfilled" }, { status: "cancelled" }, { deleted: true }] },
      { $set: { "client.pack": to_pack } },
      { session }
    );
    if (!ok) throw new Error(`failed to update order client with new pack n: ${n} nModified: ${nModified} ok: ${ok}`);
  }
  {
    const { n, nModified, ok } = await Pickup.updateMany(
      { "client.pack": from_pack, $nor: [{ status: "fulfilled" }, { status: "cancelled" }, { deleted: true }] },
      { $set: { "client.pack": to_pack } },
      { session }
    );
    if (!ok) throw new Error(`failed to update pickup client with new pack n: ${n} nModified: ${nModified} ok: ${ok}`);
  }
  {
    const { n, nModified, ok } = await Transfer.updateMany(
      { "client.pack": from_pack, $nor: [{ status: "fulfilled" }, { status: "cancelled" }, { deleted: true }] },
      { $set: { "client.pack": to_pack } },
      { session }
    );
    if (!ok) throw new Error(`failed to update pickup client with new pack n: ${n} nModified: ${nModified} ok: ${ok}`);
  }
  {
    const { n, nModified, ok } = await Cycle.updateMany(
      { "to.client.pack": from_pack, status: "active" },
      { $set: { "to.client.pack": to_pack } },
      { session }
    );

    if (!ok) throw new Error(`failed to update cycles with new pack n: ${n} nModified: ${nModified} ok: ${ok}`);
  }
};
