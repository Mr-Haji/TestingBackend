import http from "http";
import express from "express";
import cookies from "cookie-parser";
import cors from "cors";
import morgan from "morgan";
import { checkRemoteAuth, getCorsOptions } from "@config/linked/utils";
import { errorHandler } from "@linked/errors/handler";
import convertRoutes from "@modulesA/convert/routes";
import { expressMeta } from "@linked/metadata/xprs";

export const app = express();

app.use(express.json({ limit: "50mb" }));

app.use(cookies());

app.use(cors(getCorsOptions()));

app.use(
  morgan(
    "DEBUG: :method :url status=:status response-time=:response-time[0]ms total-time=:total-time[0]ms date=':date[web]' from=:remote-addr device=:user-agent"
  )
);

app.use(checkRemoteAuth);

app.use("/convert", convertRoutes);

app.use(expressMeta);

app.use(errorHandler);

const server = http.createServer(app);

export default server;
