import { handler } from "@defs/request";
import HttpSuccess from "@linked/http/HttpSuccess";

import { getOrders } from "../services/getOrders";
import { ensureSession, ensureUser } from "@config/utils/misc";
import { addOrder } from "../services/addOrder";
import { editOrder } from "../services/editOrder";
import { trackOrder } from "../services/trackOrder";
import { getFileOrders } from "../services/getFileOrders";
import { editOrders } from "../services/editOrders";
import { delOrder } from "../services/delOrder";
import { getOrdersExcel } from "../services/getOrdersExcel";
import { getOrderUpdates } from "../services/getOrderUpdates";
import { getPrintableOrders } from "../services/getPrintable";
import { createTransferBack } from "../services/createTransferBack";
import { updateOrderRating } from "../services/updateOrderRating";
import { syncIntegrationOrders } from "../services/syncIntegrationOrders";
import { updateOrderTrace } from "../services/updateOrderTrace";

export const getOrdersController: handler = async (req, res) => {
  req.purpose = "Get Orders";
  const user = ensureUser(req.user);
  const orders = await getOrders(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: orders }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getOrderController: handler = async (req, res) => {
  req.purpose = "Get Order";
  const user = ensureUser(req.user);
  const orders = await getOrders({ _id: req.params.id }, { ...req.qOptions, limit: 1 }, user, true);
  const order = orders[0];
  const resp = new HttpSuccess({ data: order }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getExcelOrdersController: handler = async (req, res) => {
  req.purpose = "Get Excel Orders";
  const user = ensureUser(req.user);
  const buffer = await getOrdersExcel(req.qFilter, req.qOptions, user);
  res.set("Content-Type", "application/vnd.ms-excel");
  res.send(buffer);
};

export const addOrderController: handler = async (req, res) => {
  req.purpose = "Add Order";

  const data = req.body;
  const user = ensureUser(req.user);

  const order = await addOrder(data, user);

  const resp = new HttpSuccess({ data: order }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editOrderController: handler = async (req, res) => {
  req.purpose = "Edit Order";

  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const order = await editOrder(id, data, user, session);
  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: order }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const getFileOrdersController: handler = async (req, res) => {
  req.purpose = "Get Orders From File";
  const { file } = req;

  const orders = await getFileOrders(file);
  const resp = new HttpSuccess({ data: orders }, req.purpose);
  return res.status(200).json(resp.payload);
};

export const trackOrderController: handler = async (req, res) => {
  req.purpose = "Track Order";
  const phone = req.query.phone + "";

  const order = await trackOrder(phone);
  const resp = new HttpSuccess({ data: order }, req.purpose);
  return res.status(200).json(resp.payload);
};

export const editOrdersController: handler = async (req, res) => {
  req.purpose = "Edit Multiple Orders";
  const data = req.body;
  const user = ensureUser(req.user);

  const results = await editOrders(data, user);

  const resp = new HttpSuccess({ data: results }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const delOrderController: handler = async (req, res) => {
  req.purpose = "Delete Order";
  const id = req.params.id;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const order = await delOrder(id, user, session);
  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: order }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getOrderUpdatesController: handler = async (req, res) => {
  req.purpose = "Get Order Updates";
  const user = ensureUser(req.user);

  const orders = await getOrderUpdates(req.body, user);

  const resp = new HttpSuccess({ data: orders }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const getPrintableOrdersController: handler = async (req, res) => {
  req.purpose = "Get Printable Orders";
  const user = ensureUser(req.user);
  const orders = await getPrintableOrders(req.qFilter, user);
  const resp = new HttpSuccess({ data: orders }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const returnOrderItemsController: handler = async (req, res) => {
  req.purpose = "Return Order Items";
  const id = req.params.id;
  const user = ensureUser(req.user);

  const order = await createTransferBack(id, user);

  const resp = new HttpSuccess({ data: order }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const updateOrderRatingController: handler = async (req, res) => {
  req.purpose = "Update Rating";

  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);
  const order = await updateOrderRating(id, data, user);
  const resp = new HttpSuccess({ data: id }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const syncIntegrationOrdersController: handler = async (req, res) => {
  req.purpose = "Trigger Order Integration Sync";
  const user = ensureUser(req.user);

  const response = await syncIntegrationOrders(req.body, user);

  const resp = new HttpSuccess({ data: response }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const updateOrderTraceController: handler = async (req, res) => {
  req.purpose = "Update Order Trace";
  
  res.setHeader('Accept-CH', 'Sec-CH-UA, Sec-CH-UA-Mobile, Sec-CH-UA-Platform');
  res.setHeader('Permissions-Policy', 'ch-ua=(), ch-ua-mobile=(), ch-ua-platform=()');
  
  const user = ensureUser(req.user);
  const orderId = req.params.id;
  const traceData = {
    ...req.body,
    fingerprintData: {
      ...req.body.fingerprintData,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
      referer: req.headers.referer,
      origin: req.headers.origin,
      method: req.method,
      path: req.path,
      query: req.query,
      headers: {
        host: req.headers.host,
        connection: req.headers.connection,
        accept: req.headers.accept,
        'accept-language': req.headers['accept-language'],
        'accept-encoding': req.headers['accept-encoding'],
        'sec-fetch-dest': req.headers['sec-fetch-dest'],
        'sec-fetch-mode': req.headers['sec-fetch-mode'],
        'sec-fetch-site': req.headers['sec-fetch-site'],
        'sec-fetch-user': req.headers['sec-fetch-user'],
        'sec-ch-ua': req.headers['sec-ch-ua'],
        'sec-ch-ua-mobile': req.headers['sec-ch-ua-mobile'],
        'sec-ch-ua-platform': req.headers['sec-ch-ua-platform'],
      }
    }
  };

  const order = await updateOrderTrace(orderId, traceData, user);
  const resp = new HttpSuccess({ data: order }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
