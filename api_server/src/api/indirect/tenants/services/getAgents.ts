import User from "@models/User";

export const getAgents = async (tenant_id: string) => {
  const agents = await User.find(
    {
      $or: [
        { role: "followup", "followup.tenant._id": tenant_id },
        { role: "commercial", "commercial.tenant._id": tenant_id },
      ],
    },
    "name phone role"
  ).lean();

  return agents;
};
