import SystemEvent from "@config/linked/models/SystemEvent";
import { escapeRegex, getDateFromWords } from "@config/utils/misc";
import { ISystemEvent } from "@defs/systemEvent";
import { FilterQuery, QueryOptions, Document } from "mongoose";

export const SystemEventService = {
  insertSystemEvent: async (data: any) => {
    return await SystemEvent.create(data);
  },

  getSystemEvents: async (filter: FilterQuery<ISystemEvent> = {}, options: QueryOptions = {}): Promise<ISystemEvent[]> => {
    options.sort ||= { timestamp: -1 };

    let duplicate_filter = { ...filter };

    if (filter.keyword) {
      filter.keyword = escapeRegex(filter.keyword);
      const regex = new RegExp(filter.keyword, "i");
      duplicate_filter["$or"] = [
        { _id: regex },
        { "data.type": regex },
        { "data.phone": regex },
        { "data.fingerprint": regex },
        { "data.clientIP": regex },
        { "data.metadata.action": regex },
        { "data.user._id": regex },
        { "data.user.role": regex },
        { "data.user.email": regex },
        { "data.user.name": regex },
      ];

      // @ts-ignore
      delete duplicate_filter.keyword;
    }

    if (filter.date) {
      const date = getDateFromWords(filter.date);
      if (date) {
        duplicate_filter.timestamp = { $gte: date };
      }

      // @ts-ignore
      delete duplicate_filter.date;
    }

    const systemEvents = await SystemEvent.find(duplicate_filter, null, options);
    return systemEvents;
  },

  getSystemEventById: async (id: string): Promise<any | null> => {
    return await SystemEvent.findById(id);
  },
}; 