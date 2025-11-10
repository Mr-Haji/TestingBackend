import http from "http";
import express from "express";
import cookies from "cookie-parser";
import compression from "compression";
import cors from "cors";
// @ts-ignore
import morgan from "morgan";
import { errorHandler } from "@linked/errors/handler";
import { checkRemoteAuth, getCorsOptions, trackRequestTime } from "@config/linked/utils";
import userRoutes from "@modulesA/users/routes";
import productRoutes from "@modulesA/products/routes";
import pickupRoutes from "@modulesA/pickups/routes";
import purgeRoutes from "@modulesA/purges/routes";
import transferRoutes from "@modulesA/transfers/routes";
import containerRoutes from "@modulesA/containers/routes";
import orderRoutes from "@modulesA/orders/routes";
import cycleRoutes from "@modulesA/cycles/routes";
import delivererToWarehouseCycleRoutes from "@modulesA/delivererToWarehouseCycles/routes";
import itemRoutes from "@modulesA/items/routes";
import ticketRoutes from "@modulesA/tickets/routes";

//
import authRoutes from "@modulesB/auth/routes";
import citiesRoutes from "@modulesB/cities/routes";
import searchRoutes from "@modulesB/search/routes";
import notificationRoutes from "@modulesB/notifications/routes";
import metaRoutes from "@modulesB/meta/routes";
import feesRoutes from "@modulesB/fees/routes";
import printRoutes from "@modulesB/print/routes";
import balanceRoutes from "@modulesB/balance/routes";
import inputClients from "@modulesB/input_clients/routes";
import inputWarehouses from "@modulesB/input_warehouses/routes";
import inputDeliverers from "@modulesB/input_deliverers/routes";

import incidentsRoutes from "@modulesB/incidents/routes";
import referralRoutes from "@modulesB/referrals/routes";
import visitRoutes from "@modulesB/visits/routes";
import altRoutes from "@modulesB/alternatives/routes";
import inputOptions from "@modulesB/input_options/routes";
import bannersRoutes from "@modulesB/banners/routes";
import supportCategoriesRoutes from "@modulesB/support_categories/routes";
import autoMessagesRoutes from "@modulesB/auto_messages/routes";
import autoSmsRoutes from "@modulesB/auto_sms/routes";

//
import clientRoutes from "@modulesC/clients/routes";
import invoicesRoutes from "@modulesC/invoices/routes";
import delivererRoutes from "@modulesC/deliverers/routes";
import clientCycleRoutes from "@modulesC/clientCycles/routes";
import tenantCycleRoutes from "@modulesC/tenantCycles/routes";
import warehouseCycleRoutes from "@modulesC/warehouseCycles/routes";
import warehouseRoutes from "@modulesC/warehouses/routes";
import tenantsRoutes from "@modulesC/tenants/routes";

//
import snapshotRoutes from "@modulesD/snapshots/routes";
import debugRoutes from "@modulesD/debug/routes";
import { expressMeta } from "@config/linked/metadata/xprs";
import { metricsEndpoint, metricsMiddleware, metricsAuth } from "@libs/metrics";
import systemEventsRoutes from "@modulesA/systemEvents/routes";
import expressWinston from 'express-winston';
import { logger } from "@config/utils/logger";

export const app = express();

// only use express.json on routes where its needed
app.use(express.json({ limit: "1mb" }));

app.use(compression());

app.use(cookies());

app.use(cors(getCorsOptions()));

app.use(
  morgan(
    "DEBUG: :method :url status=:status response-time=:response-time[0]ms total-time=:total-time[0]ms date=':date[web]' from=:remote-addr device=:user-agent"
  )
);

app.use(metricsMiddleware);

app.use(checkRemoteAuth);

// Log all HTTP requests
app.use(
  expressWinston.logger({
    winstonInstance: logger,
    meta: true,
    msg: '{{req.method}} {{req.url}} {{res.statusCode}} {{res.responseTime}}ms',
    expressFormat: false,
    colorize: false
  })
);

// Error logger
app.use(
  expressWinston.errorLogger({
    winstonInstance: logger
  })
);

app.use("/users", userRoutes);
app.use("/products", productRoutes);
app.use("/items", itemRoutes);
app.use("/pickups", pickupRoutes);
app.use("/purges", purgeRoutes);
app.use("/transfers", transferRoutes);
app.use("/containers", containerRoutes);
app.use("/orders", orderRoutes);
app.use("/cycles", cycleRoutes);
app.use("/delivererToWarehouseCycles", delivererToWarehouseCycleRoutes);
app.use("/tickets", ticketRoutes);

app.use("/auth", authRoutes);
app.use("/cities", citiesRoutes);
app.use("/fees", feesRoutes);
app.use("/search", searchRoutes);
app.use("/notifications", notificationRoutes);
app.use("/banners", bannersRoutes);
app.use("/supportCategories", supportCategoriesRoutes);
app.use("/autoMessages", autoMessagesRoutes);
app.use("/tenants", tenantsRoutes);
app.use("/meta", metaRoutes);
app.use("/input_clients", inputClients);
app.use("/input_warehouses", inputWarehouses);
app.use("/input_deliverers", inputDeliverers);
app.use("/auto_sms", autoSmsRoutes);

// transition above to this \/
app.use("/input_options", inputOptions);

app.use("/print", printRoutes);
app.use("/balance", balanceRoutes);
app.use("/incidents", incidentsRoutes);
app.use("/referrals", referralRoutes);
app.use("/visits", visitRoutes);
app.use("/alternatives", altRoutes);

app.use("/invoices", invoicesRoutes);
app.use("/deliverers", delivererRoutes);
app.use("/clientCycles", clientCycleRoutes);
app.use("/tenantCycles", tenantCycleRoutes);

app.use("/warehouseCycles", warehouseCycleRoutes);
app.use("/warehouses", warehouseRoutes);
app.use("/clients", clientRoutes);

app.use("/snapshots", snapshotRoutes);
app.use("/debug", debugRoutes);

app.use("/systemEvents", systemEventsRoutes);

app.use("/", expressMeta);
app.get("/metrics", metricsAuth, metricsEndpoint);

app.use(errorHandler);

const server = http.createServer(app);

export default server;
