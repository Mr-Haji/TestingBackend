import Visit from "@models/Visit";
import { ClientSession } from "mongoose";
import { DEFAULT_REFERRAL_RATE } from "../../../../config/linked/constants";
import Payment from "../../../../config/linked/models/Payment";
import ReferrerStat from "../../../../config/linked/models/ReferrerStat";
import User from "../../../../config/linked/models/User";
import { IReferrerSummary } from "../../../../config/linked/types/referral";
import { IReferrerStat } from "../../../../config/linked/types/referrer_stat";
import { getCurrentCycle, addPaymentToCycle } from "../../../main/cycles/utils";

export const getClientReferralData = async (client_id: string): Promise<IReferrerStat["referrals"]> => {
  return (await ReferrerStat.findOne({ "client._id": client_id }).lean())?.referrals || [];
};

export const getReferrerStats = async (client_id: string): Promise<IReferrerSummary> => {
  const referral_data = await getClientReferralData(client_id);

  // total clicks
  const clicks = (await Visit.findOne({ client_id }, "visits").lean())?.visits ?? 0;

  // total referrals
  const referrals = referral_data.length;

  // total earnings
  const earning = referral_data.reduce((sum, data) => sum + data.total_earned, 0);

  // referrals who made money
  const legit_referrals = referral_data.filter(ref => ref.total_earned > 0).length;

  // referrals with milestones / referrals total
  const conversion_rate = legit_referrals / referrals;

  return { clicks, referrals, conversion_rate, earning };
};

export const rewardReferrer = async (
  referrer_id: string,
  client: { _id: string; date_created: Date },
  order_ids: string[],
  session: ClientSession
) => {
  const referrer_client = (
    await User.findOne(
      { role: "client", "client._id": referrer_id, isMainUser: true, active: true, "client.referral.enabled": true },
      "client._id, client.referral"
    ).lean()
  )?.client;
  if (!referrer_client) return;

  const clientCycle = await getCurrentCycle("admin-to-client", [referrer_id]);

  const referral_rate = referrer_client.referral?.rate ?? DEFAULT_REFERRAL_RATE;
  let referrer_stat = await ReferrerStat.findOne({ "client._id": referrer_id });
  if (!referrer_stat) referrer_stat = new ReferrerStat({ client: { _id: referrer_id }, referrals: [] });

  let index = referrer_stat.referrals.findIndex(ref => ref.client._id === client._id);
  if (index === -1) {
    index = referrer_stat.referrals.push({ client, fulfilled_orders: 0, total_earned: 0, timeline: [] }) - 1;
  }

  referrer_stat.referrals[index].fulfilled_orders += order_ids.length;
  referrer_stat.referrals[index].total_earned += order_ids.length * referral_rate;

  for (const order_id of order_ids) {
    referrer_stat.referrals[index].timeline.push({ order_id, rate: referral_rate });

    const payment = new Payment({
      type: "other",
      amount: referral_rate,
      status: "fulfilled",
      description: "Referral Order Fulfilled",
      details: {
        referral_id: client._id,
        rate: referral_rate,
      },
    });

    addPaymentToCycle(clientCycle, payment);
  }

  await referrer_stat.save({ session });
  await clientCycle.save({ session });
};

export const undoRewardReferre = async (referrer_id: string, client_id: string, order_id: string, session: ClientSession) => {
  console.log(`Undone order but payment not undone order_id: ${order_id}, client_id: ${client_id}, refferer_id: ${referrer_id} `);

  const referrer_stat = await ReferrerStat.findOne({ "client._id": referrer_id });
  if (!referrer_stat) return;
  for (const referral of referrer_stat.referrals) {
    if (referral.client._id !== client_id) continue;
    const undoneEntry = referral.timeline.find(entry => entry.order_id === order_id);
    if (!undoneEntry) continue;

    //  undo order
  }
};
