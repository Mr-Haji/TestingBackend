import amqp from "amqplib";
import assert from "assert";
import { queueMessage } from "../linked/types/effects";

let connection: amqp.Connection;
let channel: amqp.Channel;
const queueName = "events";

export async function connectMessageQueue() {
  if (channel) return;
  connection = await amqp.connect(`amqp://${process.env.RABBITMQ_HOST}`);
  channel = await connection.createChannel();
  console.log(`RabbitMQ connection established...`);
}

export async function pushAMQPQueue(queueMessage: queueMessage) {
  assert(!!channel);
  channel.sendToQueue(queueName, Buffer.from(JSON.stringify(queueMessage)), { contentType: "application/json" });
  return true;
}
