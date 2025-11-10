import ClientError from "@linked/errors/ClientError";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { validateDeleteImage } from "../validation/delete";
import { s3 } from "@config/utils/s3";

// import { v2 as cloudinary } from "cloudinary";

// export const delImage = async (data: any) => {
//   const fields = await validateDeleteImage(data);
//   try {
//     await cloudinary.uploader.destroy(fields.public_id);
//   } catch (err) {
//     console.log(err);
//     throw new ClientError("failed to delete file", "impossible de supprimer le fichier");
//   }

//   return fields.public_id;
// };

export const delImage = async (data: any) => {
  const fields = await validateDeleteImage(data);
  try {
    const input = {
      Bucket: process.env.AWS_BUCKET!,
      Key: fields.public_id,
    };
    const command = new DeleteObjectCommand(input);
    const response = await s3.send(command);
    console.log(response);
    console.log("deleted image " + fields.public_id);
  } catch (err) {
    console.log(err);
    throw new ClientError("failed to delete file", "impossible de supprimer le fichier");
  }

  return fields.public_id;
};
