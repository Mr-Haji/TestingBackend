import { IIncident } from "@defs/incident";
import Incident from "@models/Incident";
import { FilterQuery, QueryOptions } from "mongoose";

export const getIncidents = async (filter: FilterQuery<IIncident> = {}, options: QueryOptions = {}) => {
  const incidents = await Incident.find({}, null, {}).lean();
  return incidents;
};
