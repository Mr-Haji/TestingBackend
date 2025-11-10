import { validateJdenticon } from "../validation/jdenticon";
import jdenticon from "jdenticon";
import { v2 as cloudinary } from "cloudinary";

export const newJdenticon = async (data: any) => {
  const fields = await validateJdenticon(data);
  const config = jdenticon.configure({ backColor: "#FFFFFF" });
  const png = jdenticon.toPng(fields.value, 400, config);

  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ public_id: fields.public_id }, (err, result) => {
        if (err) reject(err);
        resolve(fields.public_id);
      })
      .end(png);
  });
};
