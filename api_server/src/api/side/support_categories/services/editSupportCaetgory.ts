import ClientError from "@config/linked/errors/ClientError";
import { validateEditSupportCategory } from "../validation/edit";
import SupportCategory from "@models/SupportCategory";

export const editSupportCaetgory = async (id: string, data: any) => {
  const supportCategory = await SupportCategory.findOne({ _id: id });
  if (!supportCategory) throw new ClientError(`supportCategory ${id} not found`);

  const fields = await validateEditSupportCategory(data);

  if (typeof fields.active === "boolean") {
    supportCategory.active = fields.active;
  }

  if (fields.category) {
    supportCategory.category = fields.category;
  }

  if (fields.sub_categories) {
    supportCategory.sub_categories = fields.sub_categories;
  }

  if (typeof fields.target === "object") {
    supportCategory.target = { ...supportCategory.target, ...fields.target };
  }

  await supportCategory.save();

  return supportCategory;
};
