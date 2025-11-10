import { model } from "mongoose";
import { userSchema, IUser } from "@defs/user";
import { genJdenticon } from "../utils";

// userSchema.pre("save", async function () {
//   const doc = this;
//   if (doc.image === null) {
//     doc.image = await genJdenticon(doc._id, "user");
//   }

//   if (doc.role === "client" && doc.client?.brand?.image === null) {
//     doc.client.brand.image = await genJdenticon(doc.client._id, "brand");
//   }
// });

// option: mongoose discriminator
const User = model<IUser>("user", userSchema);

export default User;
