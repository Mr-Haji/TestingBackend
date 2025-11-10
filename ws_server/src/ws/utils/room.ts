import { xSocket } from "@defs/request";
import { isRelatedToDocument } from "./auth";

export const handleJoinRooms = async (socket: xSocket, rooms: string[]) => {
  const notAllowed = [];
  const joined = [];
  for (const room of rooms) {
    // validate room string
    const [collection, _id] = room.split("-");
    // const related = await isRelatedToDocument(collection, _id, socket.request.user!);
    const related = true; // speed
    if (related) {
      joined.push(room);
      socket.join(room);
    } else {
      notAllowed.push(room);
    }
  }
  const res = { ok: joined, notAllowed };
  return res;
};

export const handleLeaveRooms = async (socket: xSocket, rooms: string[]) => {
  for (const room of rooms) {
    // validate room string
    socket.leave(room);
  }

  return { leftRooms: rooms }; // rooms
};

// model:detail
// model:id
export const joinGenericRooms = (socket: xSocket) => {
  const { user } = socket.request;
  if (!user) {
    console.log(`socke.user=${user}; No user found. Failing silently [crit]`);
    return;
  }
  const rooms = [];
  // rooms.push(`users:${user._id}`);
  rooms.push(`notifications:${user._id}`);

  if (user.role === "client") {
    rooms.push(
      `clients:all`,
      `products:${user.client._id}`,
      `items:${user.client._id}`,
      `pickups:${user.client._id}`,
      `transfers:${user.client._id}`,
      `purges:${user.client._id}`,
      `cycles:${user.client._id}`,
      `tickets:${user.client._id}`
    );
    if (user.isMainUser) rooms.push(`orders:${user.client._id}`);
    else rooms.push(`orders:${user._id}`);
  }

  if (user.role === "followup") {
    rooms.push(`followups:all`);
  }

  if (user.role === "admin") {
    rooms.push("admins:all");
  }

  if (user.role === "payman") {
    rooms.push(`paymans:all`);
  }

  if (user.role === "commercial") {
    rooms.push("commercials:all");
  }

  if (user.role === "deliverer") {
    rooms.push(
      "deliverers:all",
      `orders:${user._id}`,
      `pickups:${user._id}`,
      `cycles:${user._id}`,
      `products:${user._id}`,
      `items:${user._id}`
    );
  }

  if (user.role === "warehouse") {
    rooms.push(
      "warehouses:all",
      `warehouses:${user.warehouse._id}`,
      `deliverers:${user.warehouse._id}`,
      `cycles:${user.warehouse._id}`,
      `containers:${user.warehouse._id}`,
      `products:${user.warehouse._id}`,
      `items:${user.warehouse._id}`
    );

    const { working_cities, main, options } = user.warehouse;

    // working_cities.forEach(city => {
    //   if (main || options.orders) {
    //     rooms.push(`orders:${city}`);
    //   }

    //   if (main || options.pickups) {
    //     rooms.push(`pickups:${city}`);
    //   }

    //   if (main || options.transfer_out) {
    //     rooms.push(`transfers:${city}`);
    //   }

    //   if (main || options.returns) {
    //     rooms.push(`purges:${user.warehouse._id}`);
    //   }
    // });
  }
  socket.join(rooms);
};
