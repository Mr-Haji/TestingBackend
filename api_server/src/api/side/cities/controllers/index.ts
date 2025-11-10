import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureSession } from "@config/utils/misc";

import { handler } from "@defs/request";
import { addCity } from "../services/addCity";
import { delCity } from "../services/delCity";
import { getCities } from "../services/getCities";
import { getCity } from "../services/getCity";
import { setCities } from "../services/setCities";

export const getCitiesController: handler = async (req, res) => {
  req.purpose = "Get Cities";
  const cities = await getCities();
  const resp = new HttpSuccess({ data: cities }, req.purpose);
  return res.status(200).json(resp.payload);
};

export const getCityController: handler = async (req, res) => {
  req.purpose = "Get City";
  const filter = { $or: [{ _id: req.params.id }, { name: req.params.id }] };
  const city = await getCity(filter);
  const resp = new HttpSuccess({ data: city }, req.purpose);
  return res.status(200).json(resp.payload);
};

export const addCityController: handler = async (req, res) => {
  req.purpose = "Add City/Cities";
  const city_or_cities = await addCity(req.body);
  const resp = new HttpSuccess({ data: city_or_cities }, req.purpose);
  return res.status(201).json(resp.payload);
};

export const delCityController: handler = async (req, res) => {
  req.purpose = "Delete City";
  const city = await delCity(req.params.id);
  const resp = new HttpSuccess({ data: city }, req.purpose);
  return res.status(202).json(resp.payload);
};

export const setCitiesController: handler = async (req, res) => {
  req.purpose = "Set Cities";
  const data = req.body;
  const session = ensureSession(req.session);

  const cities = await setCities(data, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: cities }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
