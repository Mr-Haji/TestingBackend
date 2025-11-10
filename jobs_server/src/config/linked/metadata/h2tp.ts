import { RequestListener } from "http";

export const httpHandler: RequestListener = (req, res) => {
  if (req.url === "/") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: true }));
  }

  if (req.url === "/about") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ mode: process.env.APP_ENV, version: process.env.VERSION, name: process.env.SERVER_NAME }));
  }
};
