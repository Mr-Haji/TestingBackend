export const processSMSWithVariables = (
  body: string,
  vars: { order: string; product: string; customer: string; cost: number; address: string; deliverer?: string }
) => {
  return body
    .replace("$order", vars.order)
    .replace("$product", vars.product)
    .replace("$customer", vars.customer)
    .replace("$cost", vars.cost + " DH")
    .replace("$address", vars.address)
    .replace("$customer", vars.customer)
    .replace("$deliverer", vars.deliverer || "livreur");
};
