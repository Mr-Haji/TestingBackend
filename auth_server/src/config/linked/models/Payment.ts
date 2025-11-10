import { model } from "mongoose";
import { paymentSchema, IPayment } from "../types/payment";

const Payment = model<IPayment>("payment", paymentSchema);

export default Payment;
