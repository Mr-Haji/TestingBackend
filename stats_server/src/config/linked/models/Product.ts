import { genJdenticon } from "../utils";
import { model } from "mongoose";
import { IProduct, productSchema } from "../types/product";

productSchema.pre("save", async function () {
  const doc = this;
  // if (doc.image === null) {
  //   doc.image = await genJdenticon(doc._id, "prod");
  // }
});

const Product = model<IProduct>("product", productSchema);

export default Product;
