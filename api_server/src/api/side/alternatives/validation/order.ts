import Joi from "joi";

export const validateQuickDeliver = (
  data: any,
  status: string
): Promise<{ status: "fulfilled" | "refused" | "problem"; items?: string[]; deliverer_id: string }> => {
  const schema = getSchema(status);
  return schema.required().validateAsync(data);
};

function getSchema(status: string) {
  return Joi.object({
    status: Joi.string().valid("fulfilled", "refused", "problem").required(),
    items: Joi.array()
      .items(Joi.string().lowercase())
      .when("status", {
        is: "fulfilled",
        then: Joi.required(),
        otherwise: Joi.optional(),
      })
      .when("status", {
        is: "refused",
        then: Joi.required(),
        otherwise: Joi.optional(),
      }),
    deliverer_id: Joi.string().required(),
  });
}
