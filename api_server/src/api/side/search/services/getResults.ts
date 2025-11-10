import { findAllCollections } from "../utils";

export const getResults = async (query = "", collections = "") => {
  const results = await findAllCollections(query, collections);
  return results;
};
