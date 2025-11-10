import { IProduct } from "@defs/product";
import { reqUser } from "@defs/request";
import Product from "@models/Product";
import { FilterQuery, QueryOptions } from "mongoose";
import { processProductsFilter, processRawProducts } from "../utils/processing";
import { getClientsProducts } from "./getClientsProducts";

export const getProducts = async (filter: FilterQuery<IProduct> = {}, options: QueryOptions = {}, user: reqUser) => {
  filter = await processProductsFilter(filter, user);
  
  if (["deliverer", "warehouse","followup"].includes(user.role)) {
    return await getClientsProducts(filter, options, user);
  }
  
  const products = await Product.find(filter, undefined, options).lean();
  return await processRawProducts(products, user);
};
