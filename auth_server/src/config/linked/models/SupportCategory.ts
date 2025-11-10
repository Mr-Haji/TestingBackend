import { model } from "mongoose";
import { ISupportCategory, supportCategorySchema } from "@defs/support_category";

const SupportCategory = model<ISupportCategory>("SupportCategory", supportCategorySchema);

export default SupportCategory;
