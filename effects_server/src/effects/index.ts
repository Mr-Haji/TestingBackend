import queue from "queue";
import listenItems from "./items";
import listenTransfers from "./transfers";
import listenPickups from "./pickups";
import listenOrders from "./orders";

const callbackQueue = queue({ concurrency: 1, autostart: true });

export async function listenEffects() {
  listenItems(callbackQueue); // order?
  listenTransfers(callbackQueue); // order?
  listenPickups(callbackQueue); // order?
  listenOrders(callbackQueue); // order?

  console.log("listening for effects...");
  return;
}
