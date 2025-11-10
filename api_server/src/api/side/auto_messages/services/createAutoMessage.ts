import { validateCreateAutoMessage } from "../validation/create";
import AutoMessage from "@models/AutoMessage";

export const createAutoMessage = async (data: any) => {
  const fields = await validateCreateAutoMessage(data);
  const autoMessage = await AutoMessage.create(fields);
  return autoMessage;
};
