import HttpSuccess from "@config/linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import { createBanner } from "../services/createBanner";
import { deleteBanner } from "../services/deleteBanner";
import { editBanner } from "../services/editBanner";
import { getBanners } from "../services/getBanners";
import { getMatchingBanners } from "../services/getMatchingBanners";

export const getBannersController: handler = async (req, res) => {
  req.purpose = "Get Banners";
  const banners = await getBanners(req.qFilter, req.qOptions);
  const resp = new HttpSuccess({ data: banners }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getBannerController: handler = async (req, res) => {
  req.purpose = "Get Banner";
  const banners = await getBanners({ _id: req.params.id }, { limit: 1 });
  const banner = banners[0];
  const resp = new HttpSuccess({ data: banner }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const createBannerController: handler = async (req, res) => {
  req.purpose = "Create Banner";
  const banner = await createBanner(req.body);
  const resp = new HttpSuccess({ data: banner }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editBannerController: handler = async (req, res) => {
  req.purpose = "Edit Banner";
  const banner = await editBanner(req.params.id, req.body);
  const resp = new HttpSuccess({ data: banner }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const deleteBannerController: handler = async (req, res) => {
  req.purpose = "Delete Banner";
  const banner = await deleteBanner(req.params.id);
  const resp = new HttpSuccess({ data: banner }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getMatchingBannersController: handler = async (req, res) => {
  req.purpose = "Get Matching Banners";

  const page_path: string = (req.query.page_path as string) || "/";
  const user = ensureUser(req.user);

  const banners = await getMatchingBanners(user, page_path);
  const resp = new HttpSuccess({ data: banners }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
