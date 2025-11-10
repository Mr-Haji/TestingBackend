import HttpSuccess from "@linked/http/HttpSuccess";
import { handler } from "@defs/request";
import { registerClient } from "../services/register";
import { requestReset, resetPassword } from "../services/reset";
import { getState } from "../services/state";
import { checkVerifyCode, getVerifyCode } from "../services/verify";

export const registerController: handler = async (req, res) => {
  req.purpose = "Register User";
  const data = req.body;

  const tenant = req.tenant;

  const user = await registerClient(data, false, tenant);
  const resp = new HttpSuccess({ data: user }, req.purpose, 201);

  return res.status(resp.status).json(resp.payload);
};

export const checkVerifyCodeController: handler = async (req, res) => {
  req.purpose = "Check Verification Code";
  const data = req.body;

  const user = await checkVerifyCode(data);
  const resp = new HttpSuccess({ data: user }, req.purpose, 202);

  return res.status(resp.status).json(resp.payload);
};

export const getVerifyCodeController: handler = async (req, res) => {
  req.purpose = "Get Verification Code";
  const data = req.body;
  const sent = await getVerifyCode(data);
  const resp = new HttpSuccess({ data: sent }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getResetTokenController: handler = async (req, res) => {
  req.purpose = "Get Password Reset Token";

  const data = req.body;
  const sent = await requestReset(data);

  const resp = new HttpSuccess({ data: sent }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const resetPasswordController: handler = async (req, res) => {
  req.purpose = "Reset Password";
  const data = req.body;

  const reset = await resetPassword(data);

  const resp = new HttpSuccess({ data: reset }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
