import { Document } from "mongoose";

export type IStreamEvent<type> = insertEvent<type> | updateEvent<type> | deleteEvent<type> | replaceEvent<type> | otherEvent;

/*
   _id : { <BSON Object> },
   "operationType" : "<operation>",
   "fullDocument" : { <document> },
   "ns" : {
      "db" : "<database>",
      "coll" : "<collection>"
   },
   "to" : {
      "db" : "<database>",
      "coll" : "<collection>"
   },
   "documentKey" : { "_id" : <value> },
   "updateDescription" : {
      "updatedFields" : { <document> },
      "removedFields" : [ "<field>", ... ],
      "truncatedArrays" : [
         { "field" : <field>, "newSize" : <integer> },
         ...
      ]
   },
   "clusterTime" : <Timestamp>,
   "txnNumber" : <NumberLong>,
   "lsid" : {
      "id" : <UUID>,
      "uid" : <BinData>
    }
*/

type insertEvent<type> = {
  _id: { _data: string };
  operationType: "insert";
  fullDocument?: type & Document;
  documentKey: { _id: string };
  updateDescription: undefined;
};

type deleteEvent<type> = {
  _id: { _data: string };
  operationType: "delete";
  fullDocument?: type & Document;
  documentKey: { _id: string };
  updateDescription: undefined;
};

type replaceEvent<type> = {
  _id: { _data: string };
  operationType: "replace";
  fullDocument: type & Document;
  documentKey: { _id: string };
  updateDescription: undefined;
};

type updateEvent<type> = {
  _id: { _data: string };
  operationType: "update";
  fullDocument?: type & Document;
  documentKey: { _id: string };
  updateDescription: { updatedFields?: Partial<type>; removedFields?: Array<keyof type> };
};

type otherEvent = {
  _id: { data: string };
  operationType: "drop" | "rename" | "dropDatabase" | "invalidate";
  fullDocument?: any;
  documentKey?: { _id: string };
  updateDescription: undefined;
};
