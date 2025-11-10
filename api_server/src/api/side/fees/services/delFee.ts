import ClientError from "@linked/errors/ClientError";
import Fees from "@models/Fees";

export const delFee = async (id: string) => {
  const fees = await Fees.findOne({ _id: id }, "active");
  if (!fees) {
    throw new ClientError("fees not found", "fees introuvable");
  }

  if (fees.active) {
    throw new ClientError("fees active, cant delete");
  }

  await fees.remove();
  return fees;
};
