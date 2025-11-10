import { xRequest } from "../types/request";
import ClientError from "./ClientError";
import HttpFail from "../http/HttpFail";
import Joi from "joi";
import PermissionError from "./PermissionError";
import { NextFunction, Response } from "express";
import { MulterError } from "multer";
import PromptError from "./PromptError";

export const errorHandler = async (error: Error, req: xRequest, res: Response, next: NextFunction) => {
  let status = 500;
  let en = `Failed to ${req.purpose || "Process Request"}`;
  let fr = `Erreur Interne.`;
  let type = "internal";
  let details: { [key: string]: any } = { message: error.message };

  if (error instanceof ClientError) {
    status = 400;
    en = error.en;
    fr = error.fr;
    type = error.type;
    // detailts = {field: x}
  }

  if (error instanceof PromptError) {
    status = 400;
    en = error.en;
    fr = error.fr;
    type = error.type;
    details = { confirm_text: error.confirm_text };
  }

  if (error instanceof PermissionError) {
    status = error.status;
    en = error.en;
    fr = error.fr;
    type = error.type;
  }

  if (error instanceof Joi.ValidationError) {
    status = 400;
    en = error.message;
    fr = error.message;
    type = "client";
    // detailts = {field: x}
  }

  if (error instanceof MulterError) {
    status = 400;
    en = error.message;
    fr = error.message;
    type = "client";
  }

  const resp = new HttpFail(en, fr, status, type, details);
  res.status(resp.status).json(resp.payload);

  if (status === 500) {
    console.log(error);
  }

  await req.session?.abortTransaction();
  req.session?.endSession();
};
