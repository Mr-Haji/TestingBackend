import { IAutoMessage } from "@defs/auto_message";
import AutoMessage from "@models/AutoMessage";

export const getMatchingAutoMessages = async (message: string, status?: string, page_path?: string): Promise<IAutoMessage[]> => {
  const query = [];

  if (status) {
    query.push({ "target.status": status });
  }

  query.push({
    $or: [{ "target.pages.0": { $exists: false } }, { "target.pages": page_path === "*" ? { $exists: true } : page_path }],
  });
  query.push({
    $or: [{ "target.category": message }, { "target.subcategories": { $in: [message] } }],
  });

  const autoMessages = await AutoMessage.find(
    {
      active: true,
      $and: query,
    },
    "text target.pages target.status media",
  ).lean();

  return autoMessages;
};
