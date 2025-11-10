import HttpSuccess from "@linked/http/HttpSuccess";
import { handler } from "@defs/request";
import { delImage } from "../services/delImage";
import { moveImage } from "../services/moveImage";
import { newJdenticon } from "../services/newJdenticon";

export const uploadImageController: handler = async (req, res) => {
  req.purpose = "Upload an Image";
  // @ts-ignore
  const image = req.file?.key;
  const resp = new HttpSuccess({ data: image }, req.purpose);
  return res.status(201).json(resp.payload);
};

export const uploadFileController: handler = async (req, res) => {
  req.purpose = "Upload a File";
  // @ts-ignore
  const file = req.file?.key;
  const resp = new HttpSuccess({ data: file }, req.purpose);
  return res.status(201).json(resp.payload);
};

export const uploadAudioController: handler = async (req, res) => {
  req.purpose = "Upload an Audio";
  // @ts-ignore
  const audio = req.file?.key;
  const resp = new HttpSuccess({ data: audio }, req.purpose);
  return res.status(201).json(resp.payload);
};

export const moveImageController: handler = async (req, res) => {
  req.purpose = "Move Image";
  const image = await moveImage(req.body);
  const resp = new HttpSuccess({ data: image }, req.purpose);
  return res.json(resp.payload);
};

export const delImageController: handler = async (req, res) => {
  req.purpose = "Delete Image";
  const image = await delImage(req.body);
  const resp = new HttpSuccess({ data: image }, req.purpose);
  return res.json(resp.payload);
};

export const newJdenticonController: handler = async (req, res) => {
  req.purpose = "Generate Jdenticon";
  const image = await newJdenticon(req.body);
  const resp = new HttpSuccess({ data: image }, req.purpose);
  return res.status(201).json(resp.payload);
};
