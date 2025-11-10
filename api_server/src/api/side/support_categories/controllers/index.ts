import HttpSuccess from "@config/linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import { createSupportCategory } from "../services/createSupportCaetgory";
import { deleteSupportCategory } from "../services/deleteSupportCaetgory";
import { editSupportCaetgory } from "../services/editSupportCaetgory";
import { getSupportCaetgories } from "../services/getSupportCaetgories";
import { getMatchingSupportCategories } from "../services/getMatchingSupportCategories";

export const getSupportCaetgoriesController: handler = async (req, res) => {
  req.purpose = "Get Support Categories";
  const supportCaetgories = await getSupportCaetgories(req.qFilter, req.qOptions);
  const resp = new HttpSuccess({ data: supportCaetgories }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getSupportCategoryController: handler = async (req, res) => {
  req.purpose = "Get Support Category";
  const supportCategories = await getSupportCaetgories({ _id: req.params.id }, { limit: 1 });
  const supportCategory = supportCategories[0];
  const resp = new HttpSuccess({ data: supportCategory }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const createSupportCategoryController: handler = async (req, res) => {
  req.purpose = "Create Support Category";
  const supportCategory = await createSupportCategory(req.body);
  const resp = new HttpSuccess({ data: supportCategory }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editSupportCategoryController: handler = async (req, res) => {
  req.purpose = "Edit Support Category";
  const supportCategory = await editSupportCaetgory(req.params.id, req.body);
  const resp = new HttpSuccess({ data: supportCategory }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const deleteSupportCategoryController: handler = async (req, res) => {
  req.purpose = "Delete Support Category";
  const supportCategory = await deleteSupportCategory(req.params.id);
  const resp = new HttpSuccess({ data: supportCategory }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getMatchingSupportCategoriesController: handler = async (req, res) => {
  req.purpose = "Get Matching Support Categories";

  const page_path: string = (req.query.page_path as string) || "/";
  const user = ensureUser(req.user);

  const banners = await getMatchingSupportCategories(user, page_path);
  const resp = new HttpSuccess({ data: banners }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
