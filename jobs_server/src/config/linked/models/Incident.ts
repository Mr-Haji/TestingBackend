import { model } from "mongoose";
import { incidentSchema, IIncident } from "../types/incident";

const Incident = model<IIncident>("incident", incidentSchema);

export default Incident;
