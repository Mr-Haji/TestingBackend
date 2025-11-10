import { IOrder } from "./order";
import { ITransfer } from "./transfer";

export type itemAvailableArgs = { item_id: string; product_id: string; warehouse_id: string };
export type transferItemArgs = { transfer_id: string; item_id: string };
export type pickupFulfilledArgs = {
  products: IOrder["products"];
  warehouse_id: string;
  pickup_id: string;
};
export type transferFulfilledArgs = {
  transfer_id: ITransfer["_id"];
  container_id: string;
  items: ITransfer["items"];
  order_id?: string;
};
export type warehouseEditArgs = { warehouse_id: string; working_cities: string[]; main?: boolean };

export type orderStatusArgs = { order_id: string; status: string };

export type queueMessage =
  | { type: "pickup-fulfilled"; args: pickupFulfilledArgs }
  | { type: "transfer-fulfilled"; args: transferFulfilledArgs }
  | { type: "item-available"; args: itemAvailableArgs }
  | { type: "transfer-item"; args: transferItemArgs }
  | { type: "warehouse-edit"; args: warehouseEditArgs }
  | { type: "order-status"; args: orderStatusArgs };
