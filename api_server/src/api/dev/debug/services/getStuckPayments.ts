import Cycle from "../../../../config/linked/models/Cycle";
import { ICycle } from "../../../../config/linked/types/cycle";
import { IPayment } from "../../../../config/linked/types/payment";

export const getStuckPayments2 = async () => {
  // find all pending payments in active client cycles
  const pendingPayments = await (async () => {
    const allActiveCycles: ICycle[] = await Cycle.find({
      "to.account": "client",
      status: "active",
      "payments.status": "pending",
    }).lean();

    return allActiveCycles
      .filter(cycle => cycle.to.account === "client")
      .map(cycle =>
        cycle.payments
          .filter(pay => pay.status === "pending" && !!pay.order)
          // @ts-ignore
          .map(pay => ({ ...pay, client_id: cycle.to.client._id, cycle_id: cycle._id }))
      )
      .flat();
  })();

  // find all payments that are fulfilled
  const fulfilledPayments = await (async () => {
    const allCycles: ICycle[] = await Cycle.find({
      "to.account": "client",
      "payments.status": "fulfilled",
    }).lean();

    return allCycles
      .filter(cycle => cycle.to.account === "client")
      .map(cycle =>
        cycle.payments
          .filter(pay => pay.status === "fulfilled" && !!pay.order)
          // @ts-ignore
          .map(pay => ({ ...pay, client_id: cycle.to.client._id, cycle_id: cycle._id }))
      )
      .flat();
  })();

  // find all pending payments with fulfilled copayments
  const wrongfullyPendingPayments = pendingPayments.filter(pendingPay =>
    fulfilledPayments.some(fulfilledPay => fulfilledPay.order?._id === pendingPay.order?._id)
  );

  // list payments with cycle_id and client_id and payments and total
  const stuckPaymentsPerClient: {
    // fix later
    [key: string]: { client_id: string; payments: Array<IPayment & { cycle_id: string }>; total_amount: number };
  } = {};

  for (const payment of wrongfullyPendingPayments) {
    stuckPaymentsPerClient[payment.client_id] ??= { client_id: payment.client_id, payments: [], total_amount: 0 };

    stuckPaymentsPerClient[payment.client_id].payments.push(payment);
    stuckPaymentsPerClient[payment.client_id].total_amount += payment.amount;
  }

  return Object.values(stuckPaymentsPerClient);
};

export const getStuckPayments = async () => {
  // find all pending payments in active client cycles
  const pendingPayments = await (async () => {
    const allActiveCycles: ICycle[] = await Cycle.find({
      "to.account": "client",
      status: "active",
      "payments.status": "pending",
    }).lean();

    return allActiveCycles
      .filter(cycle => cycle.to.account === "client")
      .map(cycle =>
        cycle.payments
          .filter(pay => pay.status === "pending")
          // @ts-ignore
          .map(pay => ({ ...pay, client_id: cycle.to.client._id, cycle_id: cycle._id }))
      )
      .flat();
  })();

  // find all payments that are fulfilled
  const fulfilledPayments = await (async () => {
    const allCycles: ICycle[] = await Cycle.find({
      "to.account": "client",
      "payments.status": "fulfilled",
    }).lean();

    return allCycles
      .filter(cycle => cycle.to.account === "client")
      .map(cycle =>
        cycle.payments
          .filter(pay => pay.status === "fulfilled" && !!pay.order && pay.type !== "warehousing")
          // @ts-ignore
          .map(pay => ({ ...pay, client_id: cycle.to.client._id, cycle_id: cycle._id }))
      )
      .flat();
  })();

  // find all pending payments with fulfilled copayments
  const wrongfullyPendingPayments = pendingPayments.filter(
    pendingPay => !!pendingPay.purge || fulfilledPayments.some(fulfilledPay => fulfilledPay.order?._id === pendingPay.order?._id)
  );

  // list payments with cycle_id and client_id and payments and total
  const stuckPaymentsPerClient: {
    // fix later
    [key: string]: { client_id: string; payments: Array<IPayment & { cycle_id: string }>; total_amount: number };
  } = {};

  for (const payment of wrongfullyPendingPayments) {
    stuckPaymentsPerClient[payment.client_id] ??= { client_id: payment.client_id, payments: [], total_amount: 0 };

    stuckPaymentsPerClient[payment.client_id].payments.push(payment);
    stuckPaymentsPerClient[payment.client_id].total_amount += payment.amount;
  }

  return Object.values(stuckPaymentsPerClient);
};
