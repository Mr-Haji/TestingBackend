import { validateMoveImage } from "../validation/move";
import ClientError from "@linked/errors/ClientError";
import { CopyObjectCommand, ListBucketsCommand, PutObjectAclCommand } from "@aws-sdk/client-s3";
import { s3 } from "@config/utils/s3";
import { delImage } from "./delImage";

//import { v2 as cloudinary } from "cloudinary";
// export const moveImage = async (data: any) => {
//   const fields = await validateMoveImage(data);
//   try {
//     await cloudinary.uploader.rename(fields.public_id, fields.to_public_id);
//   } catch (err) {
//     console.log(err);
//     throw new ClientError("failed to move file", "impossible de déplacer le fichier");
//   }

//   return fields.to_public_id;
// };

export const moveImage = async (data: any) => {
  const fields = await validateMoveImage(data);
  try {
    const moveCommand = new CopyObjectCommand({
      Bucket: process.env.AWS_BUCKET!,
      CopySource: [process.env.AWS_BUCKET!, fields.public_id].join("/"),
      Key: fields.to_public_id,
      // ACL: "public-read", // not working
    });

    const publicCommand = new PutObjectAclCommand({
      ACL: "public-read",
      Bucket: process.env.AWS_BUCKET!,
      Key: fields.to_public_id,
    });

    await s3.send(moveCommand);
    await s3.send(publicCommand);

    delImage({ public_id: fields.public_id })
      .then(() => {
        console.log("cleaned up old image after move...");
      })
      .catch(err => {
        console.log(err, "failed to leanup old image after move..");
      });
  } catch (err) {
    console.log(err);
    throw new ClientError("failed to move file", "impossible de déplacer le fichier");
  }

  return fields.to_public_id;
};
