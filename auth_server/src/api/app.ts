import http from "http";
import express from "express";
import cookies from "cookie-parser";
import cors from "cors";
import morgan from "morgan";
import { getCorsOptions } from "@config/linked/utils";
import { errorHandler } from "@linked/errors/handler";
import authRoutes from "@modulesA/auth/routes";
import { expressMeta } from "@linked/metadata/xprs";
import { checkAuth } from "./main/auth/middleware/checkAuth";
import { parseTenant } from "@config/linked/tenant";

export const app = express();

app.use(express.json());

app.use(cookies());

app.use(cors(getCorsOptions()));

app.use(
  morgan(
    "DEBUG: :method :url status=:status response-time=:response-time[0]ms total-time=:total-time[0]ms date=':date[web]' from=:remote-addr device=:user-agent"
  )
);

app.use(parseTenant, checkAuth);

app.use("/auth", authRoutes);

app.use(expressMeta);

app.use(errorHandler);

const server = http.createServer(app);

export default server;
