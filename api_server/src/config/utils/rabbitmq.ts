import { handleItemAvailable, handleTransferItemScanned } from "@config/effects/item";
import { handlePickupFulfilled } from "@config/effects/pickup";
import { handleTransferFulfilled } from "@config/effects/transfer";
import { handleWarehouseEdit } from "@config/effects/warehouse";
import amqp, { ConsumeMessage } from "amqplib";
import assert from "assert";
import { queueMessage } from "../linked/types/effects";
import { parseJSON } from "./misc";
import { handleOrderStatusChange } from "../effects/order";

let connection: amqp.Connection;
let channel: amqp.Channel;
const queueName = "events";

export async function connectMessageQueue() {
  if (channel) return;
  connection = await amqp.connect(`amqp://${process.env.RABBITMQ_HOST}`);
  channel = await connection.createChannel();
  channel
    .assertQueue(queueName)
    .catch(reason => {
      console.error(reason);
      console.log("Failed to connect to RabbitMQ");
      process.exit(1);
    })
    .then(reply => {
      const { queue, messageCount, consumerCount } = reply;
      console.log(`RabbitMQ connection established... (messageCount: ${messageCount}; consumerCount: ${consumerCount}) `);

      channel.consume(queue, handleEvent, {});
    });
}

function handleEvent(msg: ConsumeMessage | null) {
  if (msg === null) {
    console.log("Consumer cancelled by server");
    return;
  }

  if (msg.properties["contentType"] !== "application/json") {
    console.log(`queue message ignored (ContentType=${msg.properties["contentType"]})`);
    return channel.ack(msg);
  }

  const data: queueMessage = parseJSON(msg.content.toString());

  switch (data?.type) {
    case "pickup-fulfilled":
      handlePickupFulfilled(data.args).finally(() => channel.ack(msg));
      break;
    case "transfer-fulfilled":
      handleTransferFulfilled(data.args).finally(() => channel.ack(msg));
      break;
    case "item-available":
      handleItemAvailable(data.args).finally(() => channel.ack(msg));
      break;
    case "transfer-item":
      handleTransferItemScanned(data.args).finally(() => channel.ack(msg));
      break;
    case "warehouse-edit":
      handleWarehouseEdit(data.args).finally(() => channel.ack(msg));
      break;
    case "order-status":
      handleOrderStatusChange(data.args).finally(() => channel.ack(msg));
      break;
    default:
      console.log(`unhandled event type: ${(data as any)?.type}`);
      break;
  }
}

export async function pushAMQPQueue(queueMessage: queueMessage) {
  assert(!!channel);
  channel.sendToQueue(queueName, Buffer.from(JSON.stringify(queueMessage)), { contentType: "application/json" });
  return true;
}
