import { phoneValidator } from "@config/utils/misc";
import { IUser } from "@defs/user";
import Joi from "joi";

function getFeeSchema(path: "warehouse" | "deliverer") {
  return Joi.object({
    order: Joi.object({
      _default: Joi.number().default(0),
      cities: Joi.array()
        .unique("city")
        .items(
          Joi.object({
            _id: Joi.any().custom((value, helpers) => undefined),
            city: Joi.string().trim().lowercase().required(),
            fee: Joi.number().required(),
          })
        )
        .default([]),
    }).required(),
    pickup: Joi.object({
      _default: Joi.number().default(0),
      cities: Joi.array()
        .unique("city")
        .items(
          Joi.object({
            _id: Joi.any().custom((value, helpers) => undefined),
            city: Joi.string().trim().lowercase().required(),
            fee: Joi.number().required(),
          })
        )
        .default([]),
    }).required(),
    refusal: Joi.object({
      _default: Joi.number().default(0),
      cities: Joi.array()
        .unique("city")
        .items(
          Joi.object({
            _id: Joi.any().custom((value, helpers) => undefined),
            city: Joi.string().trim().lowercase().required(),
            fee: Joi.number().required(),
          })
        )
        .default([]),
    }).required(),
    packaging:
      path !== "warehouse"
        ? Joi.forbidden()
        : Joi.object({
            _default: Joi.number().default(0),
            conditions: Joi.array()
              .unique("type")
              .items(
                Joi.object({
                  _id: Joi.any().custom((value, helpers) => undefined),
                  type: Joi.string().trim().lowercase().required(),
                  fee: Joi.number().required(),
                })
              )
              .default([]),
          }).required(),
  });
}

const oldInfo = Joi.object({
  _id: Joi.string().trim().required(),
});

const newClientInfo = Joi.object({
  location: Joi.object({
    city: Joi.string().trim().lowercase().required(),
    address: Joi.string().trim().required(),
  }).required(),
});

const newWarehouseInfo = Joi.object({
  name: Joi.string().trim().min(2).required(),
  city: Joi.string().trim().lowercase().required(),
  working_cities: Joi.array().items(Joi.string().trim().lowercase()).default([]),
  bank: Joi.object({
    number: Joi.string()
      .replace(/\s/g, "")
      .length(24)
      .pattern(/^[0-9]+$/),
    name: Joi.string().trim().min(2).required(),
  }).required(),
  fees: Joi.object({
    warehouse: getFeeSchema("warehouse"),
    deliverer: getFeeSchema("deliverer"),
  }).required(),
  options: Joi.object({
    pickups: Joi.boolean().default(false),
    returns: Joi.boolean().default(false),
    orders: Joi.boolean().default(true),
    transfer_in: Joi.boolean().default(false),
    transfer_out: Joi.boolean().default(false),
    lock_items: Joi.boolean().default(false),
  }).required(),
  active: Joi.boolean().default(true),
});

const newTenantInfo = Joi.object({
  domain: Joi.string().domain().trim().required(),
  title: Joi.string().trim().required(),
  tenant_rate: Joi.number().required(),
  pack: Joi.string().trim().empty(""),
  bank: Joi.object({
    number: Joi.string()
      .replace(/\s/g, "")
      .length(24)
      .pattern(/^[0-9]+$/)
      .required(),
    name: Joi.string().trim().min(2).required(),
  }),
  styles: Joi.object({
    brandLogo: Joi.string().trim(),
    logoIcon: Joi.string().trim(),
    favicon: Joi.string().trim(),
    primaryColor: Joi.string().trim(),
    secondaryColor: Joi.string().trim(),
    primaryColorAlt: Joi.string().trim(),
    secondaryColorAlt: Joi.string().trim(),
    linkColor: Joi.string().trim(),
    backgroundColor: Joi.string().trim(),
  }),
});

export const validateAddUser = async (data: any, role: IUser["role"]): Promise<Omit<IUser, "_id">> => {
  const schema = getSchema(role);
  return await schema.required().validateAsync(data);
};

function getSchema(role: IUser["role"]) {
  if (!["admin", "warehouse", "commercial"].includes(role)) {
    throw new Error(`${role} has no business creating users`);
  }
  const delivererInfo = getDelivererSchema(role);

  // for now;
  const schema = Joi.object({
    name: Joi.string().trim().required(),
    email: Joi.string().trim().lowercase().email(),
    phone: Joi.string().trim().custom(phoneValidator).required(),
    password: Joi.string().min(6).required(),
    government_id: Joi.string().trim().empty(""),
    government_image: Joi.string().trim().empty(""),
    image: Joi.string().trim().empty(""),
    role: Joi.string()
      .trim()
      .valid(
        ...(role === "admin"
          ? ["admin", "client", "warehouse", "deliverer", "followup", "payman", "commercial", "tenant"]
          : role === "warehouse"
          ? ["deliverer"]
          : role === "commercial"
          ? ["client"]
          : [])
      )
      .required(),
    active: Joi.boolean().optional(),
    identity_verified: Joi.boolean().optional(),
    client: newClientInfo.when("role", {
      is: "client",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
    warehouse: warehouseSchema.when("role", {
      is: "warehouse",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
    tenant: newTenantInfo.when("role", {
      is: "tenant",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
    followup: Joi.object({}).when("role", { is: "followup", then: Joi.optional(), otherwise: Joi.forbidden() }),
    commercial: Joi.object({}).when("role", { is: "commercial", then: Joi.optional(), otherwise: Joi.forbidden() }),
    // warehouse: Joi.alternatives().try(oldInfo, newWarehouseInfo).when("role", {
    //   is: "warehouse",
    //   then: Joi.required(),
    //   otherwise: Joi.forbidden(),
    // }),
    // client: Joi.alternatives().try(oldInfo, newClientInfo).when("role", {
    //   is: "client",
    //   then: Joi.required(),
    //   otherwise: Joi.forbidden(),
    // }),
    deliverer: delivererInfo.when("role", {
      is: "deliverer",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
    access_restrictions: Joi.object({
      pages: Joi.array().items(Joi.string().trim()),
      statuses: Joi.object().pattern(Joi.string().trim(), Joi.array().items(Joi.string().trim())),
    }).optional(),
  }).oxor("client", "warehouse", "deliverer", "followup", "admin", "commercial", "payman");

  return schema;
}

function getDelivererSchema(role: string) {
  return Joi.object({
    warehouse: role === "admin" ? oldInfo.required() : Joi.forbidden(),
    options: Joi.object({
      cities: Joi.array().items(Joi.string().trim().lowercase()).default([]),
      pickups: Joi.boolean().default(false),
      orders: Joi.boolean().default(true),
      purges: Joi.boolean().default(false),
    }).required(),
  });
}

const warehouseSchema = Joi.custom((value, helpers) => {
  try {
    const res = oldInfo.validate(value);
    if (res.error) throw new Error(res.error.message);
    return res.value;
  } catch (err) {
    const res = newWarehouseInfo.validate(value);
    if (res.error) throw new Joi.ValidationError(res.error.message, res.error.details, value);
    return res.value;
  }
});
