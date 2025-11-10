import path from "path";
import fs from "fs";
import http from "http";
import https from "https";
import { getCorsOrigin } from "@config/linked/utils";
import { watchAllCollections } from "./streams";
import { requiresSocketAuth } from "./utils/auth";
import { handleJoinRooms, handleLeaveRooms, joinGenericRooms } from "./utils/room";
import { httpHandler } from "@config/linked/metadata/h2tp";
require("events").captureRejections = true;

const server = http.createServer(httpHandler);

const options = {
  serveClient: false,
  // below are engine.IO options
  pingInterval: 10000,
  pingTimeout: 5000,
  cookie: false,
  cors: {
    // for tenant
    // origin: getCorsOrigin(),
    origin: true,
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
    transports: ["websocket", "polling"],
    credentials: true,
  },
  allowEIO3: true,
};

const io = require("socket.io")(server, options);

io.use(requiresSocketAuth);

io.on("connection", (socket: any) => {
  // client connecting twice wtf
  console.log(`connection ${socket.id}`);
  socket.emit("welcome");

  joinGenericRooms(socket);

  socket.on("watch", (rooms: string[], callback?: any) => {
    handleJoinRooms(socket, rooms).then(res => callback?.(res));
  });
  socket.on("unwatch", (rooms: string[], callback?: any) => {
    handleLeaveRooms(socket, rooms).then(res => callback?.(res));
  });

  socket[Symbol.for("nodejs.rejection")] = (err: any) => {
    console.log("socketio error captured ", err);
  };
  // ...
});

export function startWatching() {
  watchAllCollections(io);
}
export default server;
