import ClientError from "@linked/errors/ClientError";
import Item from "@models/Item";

export const delItem = async (id: string) => {
  const item = await Item.findOne({ _id: id });
  if (!item) {
    //
    throw new ClientError("Item not found", "Article introuvable");
  }

  if (item.status !== "awaiting pickup") {
    // item cannot be deleted while it is ${item.status};
    throw new ClientError(
      `Item cannot be deleted while it is: ${item.status}`,
      `L'article ne peut pas être supprimé lorsqu'il est ${item.status}`
    );
  }

  return await item.remove();
};
