import { phoneValidator } from "@config/utils/misc";
import { IUser, IBaseUser } from "@defs/user";
import Joi from "joi";

function getFeeSchema(path: "warehouse" | "deliverer", role: string) {
  return Joi.object({
    order:
      path === "warehouse" && role !== "admin"
        ? Joi.forbidden()
        : Joi.object({
          _default: Joi.number(),
          cities: Joi.array()
            .unique("city")
            .items(
              Joi.object({
                _id: Joi.string(),
                city: Joi.string().trim().lowercase().required(),
                fee: Joi.number().required(),
              }),
            )
            .default([]),
        }),
    pickup:
      path === "warehouse" && role !== "admin"
        ? Joi.forbidden()
        : Joi.object({
          _default: Joi.number(),
          cities: Joi.array()
            .unique("city")
            .items(
              Joi.object({
                _id: Joi.string(),
                city: Joi.string().trim().lowercase().required(),
                fee: Joi.number().required(),
              }),
            )
            .default([]),
        }),
    refusal:
      path === "warehouse" && role !== "admin"
        ? Joi.forbidden()
        : Joi.object({
          _default: Joi.number(),
          cities: Joi.array()
            .unique("city")
            .items(
              Joi.object({
                _id: Joi.string(),
                city: Joi.string().trim().lowercase().required(),
                fee: Joi.number().required(),
              }),
            )
            .default([]),
        }),
    packaging:
      path !== "warehouse"
        ? Joi.forbidden()
        : Joi.object({
          _default: Joi.number(),
          conditions: Joi.array()
            .unique("type")
            .items(
              Joi.object({
                _id: Joi.string(),
                type: Joi.string().trim().lowercase().required(),
                fee: Joi.number().required(),
              }),
            )
            .default([]),
        }),
  });
}

export const validateEditUser = async (
  data: any,
  reqRole: any,
  userRole: any,
): Promise<Partial<Omit<IBaseUser, "_id" | "deleted" | "timestamps">>> => {
  const schema = getSchema(reqRole, userRole);
  return await schema.required().validateAsync(data);
};

function getSchema(reqRole: IUser["role"], userRole: IUser["role"]) {
  const isFather =
    reqRole === "admin" ||
    (reqRole === "warehouse" && userRole === "deliverer") ||
    (reqRole === "commercial" && userRole === "client");
  return Joi.object({
    name: Joi.string().trim(),
    email: Joi.string().trim().email().lowercase(),
    phone: Joi.string().trim().custom(phoneValidator),
    password: Joi.string().min(6),
    image: Joi.string().trim(),
    government_id: Joi.string().trim(),
    government_image: Joi.string().trim(),
    isMainUser: isFather && ["followup", "commercial", "payman"].includes(userRole) ? Joi.boolean() : Joi.forbidden(),
    client: userRole !== "client" ? Joi.forbidden() : getClientSchema(reqRole),
    warehouse: userRole !== "warehouse" ? Joi.forbidden() : getWarehouseSchema(reqRole),
    followup: userRole !== "followup" ? Joi.forbidden() : getFollowupSchema(reqRole),
    deliverer: userRole !== "deliverer" ? Joi.forbidden() : getDelivererSchema(reqRole),
    tenant: userRole !== "tenant" ? Joi.forbidden() : getTenantSchema(reqRole),
    active: isFather ? Joi.boolean() : Joi.forbidden(),
    identity_verified: ["admin", "commercial"].includes(reqRole) ? Joi.boolean() : Joi.forbidden(),
    access_restrictions: !["admin"].includes(reqRole)
      ? Joi.forbidden()
      : Joi.object({
        pages: Joi.array().items(Joi.string().trim()),
        statuses: Joi.object().pattern(Joi.string().trim(), Joi.array().items(Joi.string().trim())),
      }).optional(),
    additionalPhone: Joi.string().trim().custom(phoneValidator).optional(),
  });
}

function getClientSchema(role: string) {
  return Joi.object({
    brand: Joi.object({
      name: Joi.string().trim().min(3).max(14),
      image: Joi.string().trim(),
    }),
    location: Joi.object({
      city: Joi.string().trim(),
      address: Joi.string().trim(),
    }),
    bank: ["admin", "client", "commercial"].includes(role)
      ? Joi.object({
        number: Joi.string()
          .replace(/\s/g, "")
          .length(24)
          .pattern(/^[0-9]+$/),
        name: Joi.string().trim().min(2),
        minimum_payout: Joi.number().min(100),
      })
      : Joi.forbidden(),
    pack: ["admin", "commercial"].includes(role) ? Joi.string().lowercase().empty("").trim() : Joi.forbidden(),
    referral: !["admin"].includes(role)
      ? Joi.forbidden()
      : Joi.object({
        enabled: Joi.boolean(),
        rate: Joi.number(),
      }),
    sms: Joi.object({
      enabled: Joi.boolean(),
      rate: ["admin"].includes(role) ? Joi.number() : Joi.forbidden(),
    }),
    upsell: !["admin", "commercial"].includes(role) ? Joi.forbidden() : Joi.boolean(),
    lock_items: !["admin", "commercial"].includes(role) ? Joi.forbidden() : Joi.boolean(),
    display_warehouse_deliverer_contact: !["admin", "commercial"].includes(role) ? Joi.forbidden() : Joi.boolean(),
    display_client_team_member_contact: !["admin", "commercial"].includes(role) ? Joi.forbidden() : Joi.boolean(),
    disable_connect_as_client_from_commercial: !["admin"].includes(role) ? Joi.forbidden() : Joi.boolean(),
    assigned_commercial:
      // main commercial
      !["admin", "commercial"].includes(role)
        ? Joi.forbidden()
        : Joi.object({
          _id: Joi.string().required().allow(""),
        }),
    assigned_followup:
      // main followup
      !["admin", "followup"].includes(role)
        ? Joi.forbidden()
        : Joi.object({
          _id: Joi.string().required().allow(""),
        }),
    referrer_client: !["admin", "commercial"].includes(role)
      ? Joi.forbidden()
      : Joi.object({ _id: Joi.string().allow("").trim() }),

    tags: role !== "client" ? Joi.array().items(Joi.string().lowercase()) : Joi.forbidden(),
  });
}

function getFollowupSchema(role: string) {
  return Joi.object({
    options: role !== "admin" ? Joi.forbidden() : Joi.object({ warehouses: Joi.array().items(Joi.string().trim()) }),
  });
}

function getWarehouseSchema(role: string) {
  return Joi.object({
    name: Joi.string().trim().min(2),
    city: Joi.string().trim().min(2).lowercase(),
    working_cities: Joi.array().items(Joi.string().trim().lowercase()),
    city_metadata: !["admin", "followup"].includes(role)
      ? Joi.forbidden()
      : Joi.object({}).pattern(
        Joi.string(),
        Joi.object({
          description: Joi.string().trim(),
        }),
      ),
    bank: Joi.object({
      name: Joi.string().trim().min(2),
      number: Joi.string()
        .replace(/\s/g, "")
        .length(24)
        .pattern(/^[0-9]+$/),
    }),
    main: role === "admin" ? Joi.boolean() : Joi.forbidden(),
    fees: Joi.object({
      deliverer: getFeeSchema("deliverer", role),
      warehouse: getFeeSchema("warehouse", role),
    }),
    options:
      role !== "admin"
        ? Joi.forbidden()
        : Joi.object({
          pickups: Joi.boolean(),
          orders: Joi.boolean(),
          returns: Joi.boolean(),
          transfer_out: Joi.boolean(),
          transfer_in: Joi.boolean(),
          lock_items: Joi.boolean(),
          display_warehouse_deliverer_contact: Joi.boolean(),
          display_client_team_member_contact: Joi.boolean(),
          warehouses: Joi.array().items(Joi.string().trim()),
        }),
    dispatching:
      role !== "admin"
        ? Joi.forbidden()
        : Joi.object({
          active: Joi.boolean(),
        }),
    integration:
      role !== "admin"
        ? Joi.forbidden()
        : Joi.object({
          system: Joi.string().valid("elog", "").required(),
          apiKey: Joi.string().when("system", { is: "", then: Joi.forbidden(), otherwise: Joi.required() }),
        }),
  });
}

function getDelivererSchema(role: string) {
  return Joi.object({
    status: Joi.string().valid("available", "unavailale"),
    options:
      role === "deliverer"
        ? Joi.forbidden()
        : Joi.object({
          cities: Joi.array().items(Joi.string().lowercase()),
          pickups: Joi.boolean(),
          orders: Joi.boolean(),
          purges: Joi.boolean(),
        }),
  });
}

function getTenantSchema(role: string) {
  return Joi.object({
    domain: Joi.string().domain().trim(),
    title: Joi.string().trim(),
    tenant_rate: role === "admin" ? Joi.number() : Joi.forbidden(),
    pack: role === "admin" ? Joi.string().trim() : Joi.forbidden(),
    bank: Joi.object({
      number: Joi.string()
        .replace(/\s/g, "")
        .length(24)
        .pattern(/^[0-9]+$/),
      name: Joi.string().trim().min(2),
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
}
