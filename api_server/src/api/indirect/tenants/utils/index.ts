import ClientError from "@config/linked/errors/ClientError";
import Payment from "@models/Payment";
import User from "@models/User";
import { addPaymentToCycle, getCurrentCycle } from "@modulesA/cycles/utils";
import { ClientSession, FilterQuery } from "mongoose";
import assert from "assert";
import { IUser } from "@defs/user";

export const rewardTenant = async (
  tenant_id: string,
  client: { _id: string; brand_name: string },
  order_ids: string[],
  session: ClientSession
) => {
  const tenant_user = await User.findOne({ role: "tenant", "tenant._id": tenant_id }).lean();
  if (!tenant_user) throw new Error(`Client ${client._id} belongs to tenant ${tenant_id} but it does not exist`);

  const tenantCycle = await getCurrentCycle("admin-to-tenant", [tenant_id]);

  const tenant_rate = tenant_user.tenant!.tenant_rate;

  for (const order_id of order_ids) {
    const payment = new Payment({
      type: "other",
      amount: tenant_rate,
      status: "fulfilled",
      description: `'${client.brand_name}' Order Fulfilled`,
      details: {
        client_id: client._id,
        rate: tenant_rate,
        order_id: order_id,
      },
    });

    addPaymentToCycle(tenantCycle, payment);
  }

  await tenantCycle.save({ session });
};

export const undoTenantReward = async (tenant_id: string, client_id: string, order_id: string, session: ClientSession) => {
  console.log(`Undone order but payment not undone order_id: ${order_id}, client_id: ${client_id}, tenant_id: ${tenant_id} `);
};

export const validateAgentLimitReached = async (tenant_id: string, role: string) => {
  const filter: FilterQuery<IUser> = {};

  if (role === "followup") {
    filter["role"] = "followup";
    filter["followup.tenant._id"] = tenant_id;
  }

  if (role === "commercial") {
    filter["role"] = "commercial";
    filter["commercial.tenant._id"] = tenant_id;
  }
  const quota = 1;
  const noAgents = await User.countDocuments(filter);
  if (noAgents <= quota) return;
  throw new ClientError(`maximum allowed ${role} agents are created`, `le maximum autorisés d'agent ${role} est créé`);
};
