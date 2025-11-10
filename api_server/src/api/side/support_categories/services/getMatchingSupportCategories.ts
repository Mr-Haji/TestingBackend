import { reqUser } from "@defs/request";
import SupportCategory from "@models/SupportCategory";

export const getMatchingSupportCategories = async (user: reqUser, page_path?: string) => {
  // $and [{$or: [doesnt exist, existsandselected]}, {$or: []}]
  const supportCategories = await SupportCategory.find(
    {
      active: true,
      $and: [
        // user id not specified or specified and includes id
        // { $or: [{ "target.user_ids.0": { $exists: false } }, { "target.user_ids": user._id }] },
        // user roles not specified or specified and includes role
        // { $or: [{ "target.user_roles.0": { $exists: false } }, { "target.user_roles": user.role }] },
        // page path not specified or specified and mathes current page
        {
          $or: [
            { "target.pages.0": { $exists: false } },
            { "target.pages": page_path === "*" ? { $exists: true } : page_path },
          ],
        },
      ],
    },
    "category sub_categories target.pages"
  ).lean();

  return supportCategories;
};
