import { IOrder } from "../../../../config/linked/types/order";
import { ListWarehouse } from "../../../../config/linked/types/utils";
import { getCached, setCache } from "../../../../config/utils/redis";

type orderTimeData = { order_id: string; epoch: number };

function getSearchKey(warehouse_id: string) {
  return `warehouse_last_order_time:${warehouse_id}`;
}

export async function getPreferredWarehouseID(...warehouse_ids: string[]): Promise<string> {
  // @ts-ignore
  return "dd";
}

export async function getRankedWarehouses(warehouse_data: Array<{ _id: string }>): Promise<string[]> {
  // get warehouse last order time and sort by it, oldest first
  const warehouse_order_times = await Promise.all(
    warehouse_data.map(async wh => {
      const order_time = await getWarehouseLastOrderTime(wh._id);
      return { warehouse_id: wh._id, order_time };
    })
  );

  warehouse_order_times.sort((a, b) => (a.order_time || 0) - (b.order_time || 0));

  return warehouse_order_times.map(data => data.warehouse_id);
}

export async function getWarehouseLastOrderTime(warehouse_id: string) {
  const order_data = await getCached<orderTimeData>(getSearchKey(warehouse_id));
  return order_data?.epoch;
}

export async function updateWarehouseLastOrderTime(data: { warehouse_id: string; order_id: string }) {
  const order_data: orderTimeData = { order_id: data.order_id, epoch: Date.now() };
  return await setCache(getSearchKey(data.warehouse_id), order_data);
}
