import { Schema } from "mongoose";
import { genString } from "../utils";

interface icondition {
  _id: string;
  pack?: string;
  fee: number;
}

export interface iordercondition extends icondition {
  warehouse_city?: string;
  target_city: string;
}

export interface ipickupcondition extends icondition {
  warehouse_city?: string;
  target_city?: string;
  min_items?: number;
  max_items?: number;
}

export interface irefusalcondition extends icondition {
  target_city: string;
}

export interface itransfercondition extends icondition {
  from_city?: string;
  to_city?: string;
  min_items?: number;
  max_items?: number;
  per_item?: boolean;
}

export interface iwarehousecondition extends icondition {
  warehouse_city?: string;
  min_days?: number;
  max_days?: number;
  final?: boolean;
}

export interface IFees {
  _id: string;
  name: string;
  active: boolean;
  packs: string[];
  refusal: {
    _default: number;
    conditions: irefusalcondition[];
  };
  pickup: {
    _default: number;
    conditions: ipickupcondition[];
  };
  order: {
    _default: number;
    conditions: iordercondition[];
  };
  transfer: {
    _default: number;
    conditions: itransfercondition[];
  };
  warehousing: {
    _default: number;
    conditions: iwarehousecondition[];
  };
  timestamps: { created: Date };
}

const wSchema = new Schema(
  {
    _default: {
      type: Number,
      required: true,
    },
    conditions: {
      type: [
        {
          _id: {
            type: String,
            default: () => genString("FC"),
          },
          warehouse_city: String,
          min_days: Number,
          max_days: Number,
          final: Boolean,
          pack: String,
          fee: Number,
        },
      ],
      default: [],
    },
  },
  { _id: false }
);

const pSchema = new Schema(
  {
    _default: {
      type: Number,
      required: true,
    },
    conditions: {
      type: [
        {
          _id: {
            type: String,
            default: () => genString("FC"),
          },
          warehouse_city: String,
          target_city: String,
          min_items: Number,
          max_items: Number,
          pack: String,
          fee: Number,
        },
      ],
      default: [],
    },
  },
  { _id: false }
);

const oSchema = new Schema(
  {
    _default: {
      type: Number,
      required: true,
    },
    conditions: {
      type: [
        {
          _id: {
            type: String,
            default: () => genString("FC"),
          },
          target_city: { type: String, required: true },
          warehouse_city: String,
          pack: String,
          fee: Number,
        },
      ],
      default: [],
    },
  },
  { _id: false }
);

const tSchema = new Schema(
  {
    _default: {
      type: Number,
      required: true,
    },
    conditions: {
      type: [
        {
          _id: {
            type: String,
            default: () => genString("FC"),
          },
          from_city: String,
          to_city: String,
          min_items: Number,
          max_items: Number,
          per_item: Boolean,
          pack: String,
          fee: Number,
        },
      ],
      default: [],
    },
  },
  { _id: false }
);

const cSchema = new Schema(
  {
    _default: {
      type: Number,
      required: true,
    },
    conditions: {
      type: [
        {
          _id: {
            type: String,
            default: () => genString("FC"),
          },
          target_city: String,
          pack: String,
          fee: Number,
        },
      ],
      default: [],
    },
  },
  { _id: false }
);

export const feesSchema = new Schema<IFees>({
  _id: { type: String, default: () => genString("fe") },
  name: {
    type: String,
    required: true,
    unique: true,
  },
  packs: {
    type: [String],
    required: true,
  },
  active: {
    type: Boolean,
    default: false,
  },
  warehousing: {
    type: wSchema,
    required: true,
  },
  order: {
    type: oSchema,
    required: true,
  },
  pickup: {
    type: pSchema,
    required: true,
  },
  transfer: {
    type: tSchema,
    required: true,
  },
  refusal: {
    type: cSchema,
    required: true,
  },
});

export type publicFee = {
  request_date: string;
  order_fees: { city: string; fee: number }[];
};
