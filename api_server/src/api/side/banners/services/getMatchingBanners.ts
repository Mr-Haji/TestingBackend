import { reqUser } from "@defs/request";
import Banner from "@models/Banner";

export const getMatchingBanners = async (user: reqUser, page_path?: string) => {
  // $and [{$or: [doesnt exist, existsandselected]}, {$or: []}]
  const banners = await Banner.find(
    {
      active: true,
      $and: [
        // user id not specified or specified and includes id
        { $or: [{ "target.user_ids.0": { $exists: false } }, { "target.user_ids": user._id }] },
        // user roles not specified or specified and includes role
        { $or: [{ "target.user_roles.0": { $exists: false } }, { "target.user_roles": user.role }] },
        // page path not specified or specified and mathes current page
        {
          $or: [
            { "target.page_paths.0": { $exists: false } },
            { "target.page_paths": page_path === "*" ? { $exists: true } : page_path },
          ],
        },
      ],
    },
    "text target.page_paths"
  ).lean();

  return banners;
};
