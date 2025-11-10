import { imageFolderMap, internalFetch } from "@config/linked/utils";
import ClientError from "@linked/errors/ClientError";
// import { logError, logInfo } from "./winston";

export const useImage = async (name: string, use: string, user_id: string, failSilently?: boolean) => {
  if (!name.includes(`${user_id}`)) {
    throw new ClientError("Image cannot be used", "L'image ne peut pas être utilisée");
  }

  const folder = imageFolderMap[use];
  if (!folder) {
    throw new Error(`Unexpected Image Use: ${use}`);
  }

  const public_id = `${name}`;

  let to_public_id = `${process.env.APP_ENV}/${folder}/${name.split("/").slice(-1)[0]}`;

  try {
    await moveImage(public_id, to_public_id);
  } catch (error) {
    if (!failSilently) throw error;
  }

  return to_public_id;
};

export const clearImage = async (public_id: string) => {
  const image_service = process.env.IMAGE_SERVICE!;
  const { error } = await internalFetch(`http://${image_service}:8080/media/image`, {
    method: "DELETE",
    body: { public_id },
  });

  if (error) {
    console.log(error);
    throw new ClientError("failed to clear old image", "Echec de la suppression de l'ancienne image");
  }
};

export const moveImage = async (public_id: string, to_public_id: string) => {
  const image_service = process.env.IMAGE_SERVICE!;
  const { error } = await internalFetch(`http://${image_service}:8080/media/image`, {
    method: "PATCH",
    body: { to_public_id, public_id },
  });

  if (!error) return;
  console.log(error);
  throw new ClientError("failed to use image", "Echec de l'utilisation de l'image");
};
