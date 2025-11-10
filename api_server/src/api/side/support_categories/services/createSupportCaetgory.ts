import { validateCreateSupportCategory } from "../validation/create";
import SupportCategory from "@models/SupportCategory";

export const createSupportCategory = async (data: any) => {
  const fields = await validateCreateSupportCategory(data);
  const supportCategory = await SupportCategory.create(fields);
  return supportCategory;
};
