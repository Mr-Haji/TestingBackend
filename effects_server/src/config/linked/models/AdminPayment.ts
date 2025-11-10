import { model } from "mongoose";
import { adminPaymentSchema, IAdminPayment } from "../types/admin_payment";

const AdminPayment = model<IAdminPayment>("AdminPayment", adminPaymentSchema);

export default AdminPayment;
