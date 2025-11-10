import HttpSuccess from "@linked/http/HttpSuccess";

import { getProducts } from "../services/getProducts";
import { handler } from "@defs/request";
import { ensureSession, ensureUser } from "@config/utils/misc";
import { addProduct } from "../services/addProduct";
import { IUser } from "@defs/user";
import { editProduct } from "../services/editProduct";
import { delProduct } from "../services/delProduct";
import { getInputProducts } from "../services/getInputProducts";

export const getProductsController: handler = async (req, res) => {
  req.purpose = "Get Products";
  const user = ensureUser(req.user);
  const products = await getProducts(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: products }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getProductController: handler = async (req, res) => {
  req.purpose = "Get Product";
  const user = ensureUser(req.user);
  const products = await getProducts({ _id: req.params.id }, { ...req.qOptions, limit: 1 }, user);
  const resp = new HttpSuccess({ data: products[0] }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const addProductController: handler = async (req, res) => {
  req.purpose = "Add Product";
  const body = req.body;
  const user = ensureUser(req.user);

  const product = await addProduct(body, user);

  const resp = new HttpSuccess({ data: product }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editProductController: handler = async (req, res) => {
  req.purpose = "Edit Product";
  const body = req.body;
  const id = req.params.id;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const product = await editProduct(id, body, user, session);

  const resp = new HttpSuccess({ data: product }, req.purpose, 202);
  await session.commitTransaction();
  session.endSession();

  res.status(resp.status).json(resp.payload);
};

export const delProductController: handler = async (req, res) => {
  req.purpose = "Delete Product";
  const id = req.params.id;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const product = await delProduct(id, user, session);
  const resp = new HttpSuccess({ data: product }, req.purpose, 202);

  await session.commitTransaction();
  session.endSession();

  res.status(resp.status).json(resp.payload);
};

export const getInputProductsController: handler = async (req, res) => {
  req.purpose = "Get Input Products";

  const products = await getInputProducts(req.query as { [key: string]: string });

  const resp = new HttpSuccess({ data: products }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
