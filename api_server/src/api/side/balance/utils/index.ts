import { IAdminPayment } from "@defs/admin_payment";
import { IBaseCycle } from "@defs/cycle";
import AdminPayment from "@models/AdminPayment";
import Cycle from "@models/Cycle";

export const getAdminBalance = async (medium: IAdminPayment["medium"]) => {
  if (medium === "cash") {
    const adminCashPayments = await AdminPayment.find({ medium, status: "fulfilled" }).lean();
    return adminCashPayments.reduce((sum, payment) => sum + payment.amount, 0);
  }
  const cyclesToAdmin = (await Cycle.find({ "to.account": "admin", status: "paid" }, "total").lean()) as IBaseCycle[];
  const cyclesFromAdmin = (await Cycle.find({ "from.account": "admin", status: "paid" }, "total").lean()) as IBaseCycle[];

  const totalReceived = cyclesToAdmin.reduce((sum, cycle) => (sum += cycle.total), 0);
  const totalSent = cyclesFromAdmin.reduce((sum, cycle) => (sum += cycle.total), 0);

  const adminBankPayments = (await AdminPayment.find({ medium, status: "fulfilled" }).lean()).reduce(
    (sum, payment) => sum + payment.amount,
    0
  );
  return totalReceived - totalSent + adminBankPayments;
};
