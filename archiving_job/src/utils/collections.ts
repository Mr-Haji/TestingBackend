import { ObjectId } from "mongodb";
import { getDaysAgoDate } from "./misc";
import { destMongoDB, srcMongoDB } from "./mongo";

// orders (fulfilled), (purges)
const collectionWithItems: string[] = ["purges"];

// orders => delivered, purges => returned
const collLinkedItemStatus: { [collection: string]: string } = {
  purges: "returned",
};

export const collectionFilters = {
  orders: [{ deleted: true, "timestamps.deleted": { $lte: getDaysAgoDate(60) } }],
  pickups: [
    { deleted: true, "timestamps.deleted": { $lte: getDaysAgoDate(30 * 6) } },
    { status: "cancelled", "timestamps.cancelled": { $lte: getDaysAgoDate(30 * 6) } },
    { status: "fulfilled", "timestamps.fulfilled": { $lte: getDaysAgoDate(30 * 6) } },
  ],
  transfers: [
    { deleted: true, "timestamps.deleted": { $lte: getDaysAgoDate(30 * 6) } },
    { status: "cancelled", "timestamps.cancelled": { $lte: getDaysAgoDate(30 * 6) } },
    { status: "fulfilled", "timestamps.fulfilled": { $lte: getDaysAgoDate(30 * 6) } },
  ],
  containers: [
    { status: "discarded", "timestamps.discarded": { $lte: getDaysAgoDate(30 * 6) } },
    { status: "resolved", "timestamps.resolved": { $lte: getDaysAgoDate(30 * 6) } },
  ],
  purges: [{ "timestamps.created": { $lte: getDaysAgoDate(30 * 6) } }],

  // purges and fulfilled stuff too
};

type IMovedData = { [collection: string]: string[] };

export async function moveSrcToDest() {
  const moved_data: IMovedData = {};

  for (const [collection, filters] of Object.entries(collectionFilters)) {
    const documents = await srcMongoDB!.db().collection(collection).find({ $or: filters }).toArray();

    if (documents.length === 0) {
      console.log(`collection '${collection}' 0 documents`);
      continue;
    }

    let opResult = await destMongoDB!.db().collection(getDestCollection(collection)).insertMany(documents);
    console.log("result inserting data to collection " + getDestCollection(collection) + " ", opResult.insertedCount);

    moved_data[collection] = Object.values(opResult.insertedIds) as unknown as string[];

    if (!collectionWithItems.includes(collection)) continue;

    const linkedItems = await srcMongoDB!
      .db()
      .collection("items")
      .find({
        status: collLinkedItemStatus[collection],
        [`${collection.slice(0, -1)}._id`]: { $in: moved_data[collection] as unknown as ObjectId[] },
      })
      .toArray();

    if (linkedItems.length === 0) {
      console.log(`no ${collLinkedItemStatus[collection]} items linked with ${collection}`);
      continue;
    }

    opResult = await destMongoDB!.db().collection(getDestCollection("items")).insertMany(linkedItems);
    console.log("result inserting data to collection " + getDestCollection("items") + " ", opResult.insertedCount);

    moved_data["items"] = Object.values(opResult.insertedIds) as unknown as string[];
  }

  return moved_data;
}

export async function freeSrc(movedData: IMovedData) {
  let totalDeleted = 0;

  for (const [collection, ids] of Object.entries(movedData)) {
    const opResult = await srcMongoDB!
      .db()
      .collection(collection)
      .deleteMany({ _id: { $in: ids as unknown as ObjectId[] } });

    totalDeleted += opResult.deletedCount;
    console.log("result deleting collection " + collection + " ", opResult.deletedCount);
  }

  return totalDeleted;
}

export function getDestCollection(collection: string) {
  return "archived-" + collection;
}
