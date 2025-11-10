import { model } from "mongoose";
import { notificationSchema, INotification } from "../types/notification";

const Notification = model<INotification>("notifications", notificationSchema);

export default Notification;
