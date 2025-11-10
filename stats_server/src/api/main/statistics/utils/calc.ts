// import { ICycle } from "@defs/cycle";
// import { IOrder } from "@defs/order";
// import { IPayment } from "@defs/payment";
// import Cycle from "@models/Cycle";
// import Order from "@models/Order";
// import { FilterQuery } from "mongoose";
// import { ClientStatistic } from "../../../../config/linked/types/statistics";

// export const getFulfilledOrdersCount = async (
//   key: "client._id" | "client.user._id",
//   value: any,
//   start_date?: Date,
//   end_date?: Date
// ) => {
//   const filter: FilterQuery<IOrder> = { [key]: value, status: "fulfilled" };
//   if (start_date) {
//     filter["timestamps.fulfilled"] = { $gte: start_date };
//   }
//   if (end_date) {
//     filter["timestamps.fulfilled"] ??= {};
//     filter["timestamps.fulfilled"].$lte = end_date;
//   }

//   return await Order.countDocuments(filter);
// };

// export const getActiveOrdersCount = async (
//   key: "client._id" | "client.user._id",
//   value: any,
//   start_date = new Date(0),
//   end_date = new Date()
// ) => {
//   return await Order.countDocuments({
//     [key]: value,
//     $or: [
//       { status: "pending", "timestamps.requested": { $gte: start_date, $lte: end_date } },
//       { status: "in progress", "timestamps.started": { $gte: start_date, $lte: end_date } },
//       { status: "problem", "timestamps.interrupted": { $gte: start_date, $lte: end_date } },
//     ],
//   });
// };

// export const getCancelledOrdersCount = async (
//   key: "client._id" | "client.user._id",
//   value: any,
//   start_date = new Date(0),
//   end_date = new Date()
// ) => {
//   return await Order.countDocuments({
//     [key]: value,
//     status: "cancelled",
//     "timestamps.cancelled": { $gte: start_date, $lte: end_date },
//     deleted: { $ne: true },
//     refused: { $ne: true },
//   });
// };

// export const getRefusedOrdersCount = async (
//   key: "client._id" | "client.user._id",
//   value: any,
//   start_date: Date,
//   end_date = new Date()
// ) => {
//   return await Order.countDocuments({
//     [key]: value,
//     status: "cancelled",
//     "timestamps.cancelled": { $gte: start_date, $lte: end_date },
//     refused: true,
//     deleted: { $ne: true },
//   });
// };

// export const getCompletionRate = (fulfilled: number, cancelled: number) => {
//   return fulfilled / (fulfilled + cancelled);
// };

// // /- Fulfilled orders
// // - In progress ( "pending" + "in progress")
// // - AOV --> replaced by Taux de livraison = Fulfilled orders x 100 / (Fulfilled orders + Cancelled orders (non deleted and non refused))
// // - Estimaated earning --> replaced by earning

// export const getEarnings = async (
//   key: "client._id" | "client.user._id",
//   value: any,
//   start_date = new Date(0),
//   end_date = new Date()
// ) => {
//   const cycles = await Cycle.find(
//     {
//       [`to.${key}`]: value,
//       "timestamps.started": { $gte: start_date, $lte: end_date },
//     },
//     "pending total"
//   ).lean();

//   let sum = 0; // typescript reduce annoying;
//   for (const { total, pending } of cycles) {
//     sum += total + pending;
//   }
//   return sum;
// };

// const months = [
//   "January",
//   "February",
//   "March",
//   "April",
//   "May",
//   "June",
//   "July",
//   "August",
//   "September",
//   "October",
//   "November",
//   "December",
// ];

// export const getOrdersReport = async (key: "client._id" | "client.user._id", value: any) => {
//   const val: ClientStatistic["data"]["orders_report"] = [];

//   const date_ranges = getDateRange();

//   for (const range of date_ranges) {
//     const requested = await Order.countDocuments({
//       [key]: value,
//       "timestamps.requested": { $gte: range.start, $lte: range.end },
//       deleted: { $ne: true },
//     });

//     const fulfilled = await Order.countDocuments({
//       [key]: value,
//       status: "fulfilled",
//       "timestamps.fulfilled": { $gte: range.start, $lte: range.end },
//       deleted: { $ne: true },
//     });

//     const cancelled = await Order.countDocuments({
//       [key]: value,
//       status: "cancelled",
//       "timestamps.cancelled": { $gte: range.start, $lte: range.end },
//       deleted: { $ne: true },
//       refused: { $ne: true },
//     });

//     const refused = await Order.countDocuments({
//       [key]: value,
//       status: "cancelled",
//       "timestamps.cancelled": { $gte: range.start, $lte: range.end },
//       deleted: { $ne: true },
//       refused: true,
//     });

//     val.push({ month: months[range.start.getMonth()], requested, fulfilled, cancelled, refused });
//   }

//   return val;
// };

// export const getFinancialReport = async (key: "client._id" | "client.user._id", value: string) => {
//   const val: ClientStatistic["data"]["financial_report"] = [];
//   const date_ranges = getDateRange();
//   for (const range of date_ranges) {
//     const orders = await Order.find(
//       {
//         [key]: value,
//         status: "fulfilled",
//         "timestamps.fulfilled": { $gte: range.start, $lte: range.end },
//       },
//       "cost"
//     ).lean();

//     const cycles = await Cycle.find(
//       {
//         [`to.${key}`]: value,
//         status: "paid",
//         "timestamps.paid": { $gte: range.start, $lte: range.end },
//       },
//       "total payments"
//     ).lean();
//     //

//     val.push({
//       month: months[range.start.getMonth()],
//       total_costs: (cycles as any).reduce((sum: number, cycle: ICycle) => {
//         return (
//           sum +
//           cycle.payments.reduce((subsum: number, payment: IPayment) => {
//             if (payment.type !== "order" || payment.description !== "Order Fee") return subsum;
//             return subsum + payment.amount;
//           }, 0)
//         );
//       }, 0),
//       // @ts-ignore
//       total_earnings: orders.reduce((sum, order) => sum + order.cost, 0),
//     });
//   }
//   return val;
// };

// // function getTimeFrame(month)
// function getDateRange(months: number = 6, from: Date = new Date()) {
//   const ranges: { start: Date; end: Date }[] = [];
//   for (let i = months; i > 0; i--) {
//     const start = new Date(from.getFullYear(), from.getMonth() - i + 1, 0, 0);
//     const end = new Date(from.getFullYear(), from.getMonth() - i + 2, -1, 0);
//     // 1 month ahead and -1 day to go to last day.
//     ranges.push({ start, end });
//   }
//   return ranges;
// }

// export async function getTransferGain(start_date?: Date, end_date?: Date) {
//   const filter: FilterQuery<ICycle> = {
//     status: "paid",
//     "payments.type": "transfer",
//     $or: [{ "to.account": "admin" }, { "from.account": "admin" }], // either to or from admin
//   };
//   if (start_date) {
//     filter["timestamps.paid"] = {};
//     filter["timestamps.paid"]["$gte"] = start_date.getTime();
//   }
//   if (end_date) {
//     filter["timestamps.paid"] ??= {};
//     filter["timestamps.paid"]["$lte"] = end_date.getTime();
//   }
//   // find all paid transfers within time range that has transfer payments
//   const relatedCycles = await Cycle.find(filter, "payments to.account from.account").lean();

//   let total = 0;

//   // loop through all cycles
//   for (const cycle of relatedCycles) {
//     // is it to admin or from
//     const sign = cycle.to.account === "admin" ? 1 : cycle.from.account === "admin" ? -1 : 0;

//     for (const payment of cycle.payments) {
//       if (payment.type !== "transfer" || payment.status !== "fulfilled") continue;
//       total += payment.amount * sign;
//     }
//   }

//   return total;
// }

// export async function getDeliveredGain(start_date?: Date, end_date?: Date) {
//   const filter: FilterQuery<ICycle> = {
//     status: "paid",
//     "payments.type": "order",
//     $or: [{ "to.account": "admin" }, { "from.account": "admin" }], // either to or from admin
//   };
//   if (start_date) {
//     filter["timestamps.paid"] = {};
//     filter["timestamps.paid"]["$gte"] = start_date.getTime();
//   }
//   if (end_date) {
//     filter["timestamps.paid"] ??= {};
//     filter["timestamps.paid"]["$lte"] = end_date.getTime();
//   }
//   // find all paid transfers within time range that has transfer payments
//   const relatedCycles = await Cycle.find(filter, "payments to.account from.account").lean();

//   const gain = { in: 0, out: 0, none: 0 };

//   // loop through all cycles
//   for (const cycle of relatedCycles) {
//     // is it to admin or from

//     for (const payment of cycle.payments) {
//       const key = (() => {
//         if (cycle.to.account === "admin") {
//           return payment.amount < 0 ? "out" : "in"; // to the admin and positive amount means its in (to admin)
//         } else if (cycle.from.account === "admin") {
//           return payment.amount > 0 ? "out" : "in"; // if its from the admin and its positive means its out (from admin)
//         } else {
//           return "none";
//         }
//       })();
//       if (
//         payment.type !== "order" ||
//         !payment.order ||
//         payment.status !== "fulfilled" ||
//         !["Order Completed", "Order Fee"].includes(payment.description)
//       ) {
//         continue;
//       }
//       gain[key] += Math.abs(payment.amount);
//     }
//   }

//   return { in: gain.in, out: gain.out };
// }

// export async function getInvoicesGain(start_date?: Date, end_date?: Date) {
//   const filter: FilterQuery<ICycle> = {
//     status: "paid",
//     "payments.type": "other",
//     $or: [{ "to.account": "admin" }, { "from.account": "admin" }], // either to or from admin
//   };
//   if (start_date) {
//     filter["timestamps.paid"] = {};
//     filter["timestamps.paid"]["$gte"] = start_date.getTime();
//   }
//   if (end_date) {
//     filter["timestamps.paid"] ??= {};
//     filter["timestamps.paid"]["$lte"] = end_date.getTime();
//   }
//   // find all paid transfers within time range that has transfer payments
//   const relatedCycles = await Cycle.find(filter, "payments to.account from.account").lean();

//   const gain = { in: 0, out: 0, none: 0 };

//   // loop through all cycles
//   for (const cycle of relatedCycles) {
//     // is it to admin or from

//     for (const payment of cycle.payments) {
//       const key = (() => {
//         if (cycle.to.account === "admin") {
//           return payment.amount < 0 ? "out" : "in"; // to the admin and positive amount means its in (to admin)
//         } else if (cycle.from.account === "admin") {
//           return payment.amount > 0 ? "out" : "in"; // if its from the admin and its positive means its out (from admin)
//         } else {
//           return "none";
//         }
//       })();
//       if (payment.type !== "other" || !!payment.bonus || !!payment.order || payment.status !== "fulfilled") continue;
//       gain[key] += Math.abs(payment.amount);
//     }
//   }

//   return { in: gain.in, out: gain.out };
// }

// export async function getWarehousingGain(start_date?: Date, end_date?: Date) {
//   const filter: FilterQuery<ICycle> = {
//     status: "paid",
//     "payments.type": "warehousing",
//     $or: [{ "to.account": "admin" }, { "from.account": "admin" }], // either to or from admin
//   };
//   if (start_date) {
//     filter["timestamps.paid"] = {};
//     filter["timestamps.paid"]["$gte"] = start_date.getTime();
//   }
//   if (end_date) {
//     filter["timestamps.paid"] ??= {};
//     filter["timestamps.paid"]["$lte"] = end_date.getTime();
//   }
//   // find all paid transfers within time range that has transfer payments
//   const relatedCycles = await Cycle.find(filter, "payments to.account from.account").lean();

//   let total = 0;

//   // loop through all cycles
//   for (const cycle of relatedCycles) {
//     // is it to admin or from
//     const sign = cycle.to.account === "admin" ? 1 : cycle.from.account === "admin" ? -1 : 0;

//     for (const payment of cycle.payments) {
//       if (payment.type !== "warehousing" || payment.status !== "fulfilled") continue;
//       total += payment.amount * sign;
//     }
//   }

//   return total;
// }

// export async function getRefusedGain(start_date?: Date, end_date?: Date) {
//   const filter: FilterQuery<ICycle> = {
//     status: "paid",
//     "payments.description": "Order Refused",
//     $or: [{ "to.account": "admin" }, { "from.account": "admin" }], // either to or from admin
//   };
//   if (start_date) {
//     filter["timestamps.paid"] = {};
//     filter["timestamps.paid"]["$gte"] = start_date.getTime();
//   }
//   if (end_date) {
//     filter["timestamps.paid"] ??= {};
//     filter["timestamps.paid"]["$lte"] = end_date.getTime();
//   }
//   // find all paid transfers within time range that has transfer payments
//   const relatedCycles = await Cycle.find(filter, "payments to.account from.account").lean();

//   let total = 0;

//   // loop through all cycles
//   for (const cycle of relatedCycles) {
//     // is it to admin or from
//     const sign = cycle.to.account === "admin" ? 1 : cycle.from.account === "admin" ? -1 : 0;

//     for (const payment of cycle.payments) {
//       if (payment.type !== "order" || payment.description !== "Order Refused") continue;
//       total += payment.amount * sign;
//     }
//   }

//   return total;
// }
