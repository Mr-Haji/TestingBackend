import Joi from "joi";

export const validateTriggerRun = (role: string, job_name: any) => {
  const schema = Joi.string()
    .lowercase()
    .required()
    .valid(...getValid(role));

  return schema.validateAsync(job_name);
};

function getValid(role: string) {
  switch (role) {
    case "warehouse":
      return ["transfer_back"];
    case "admin":
      return ["backup_db", "transfer_back", "warehousing_fee", "fixit", "double_check_order_transfers"];
    default:
      return [];
  }
}
