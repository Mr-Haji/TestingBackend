const { MongoClient } = require("mongodb");
const { createTransport } = require("nodemailer");

function startup() {
  ensureEnvironment();
}

function ensureEnvironment() {
  const required = ["MONGO_URI", "SMTP_EMAIL", "SMTP_PASSWORD", "EMAIL_RECIPIENTS"];
  for (const name of required) {
    if (process.env[name]) continue;
    console.error(`Missing environemnt variable ${name}`);
    process.exit(1);
  }
}

async function main() {
  startup();
  const summary = await getSummary();
  await sendMail(summary);
  console.log("completed");
  process.exit(0);
}

async function getSummary() {
  const client = new MongoClient(process.env.MONGO_URI);
  await client.connect();

  const now = new Date();
  const start_day = now.setHours(0, 0, 0);
  const end_day = now.setHours(23, 59, 59);

  const start_month = new Date(now.setHours(0, 0, 0)).setFullYear(now.getFullYear(), now.getMonth(), 1);
  const end_month = new Date(now.setHours(0, 0, 0)).setFullYear(now.getFullYear(), now.getMonth() + 1, 0);

  const currentDay = now.getDate();
  const lastDay = new Date(end_month).getDate();
  const daysRemaining = lastDay - currentDay;

  const todayFulfilled = await client
    .db()
    .collection("orders")
    .countDocuments({
      status: "fulfilled",
      "timestamps.fulfilled": { $gte: new Date(start_day), $lte: new Date(end_day) },
    });

  const monthFulfilled = await client
    .db()
    .collection("orders")
    .countDocuments({
      status: "fulfilled",
      "timestamps.fulfilled": { $gte: new Date(start_month), $lte: new Date(end_month) },
    });

  await client.close();

  const dailyAverage = monthFulfilled / currentDay;
  const projectedTotal = (monthFulfilled + dailyAverage * daysRemaining).toFixed(0);

  const summary = {
    today_date: `${fmtDate(now)}`,
    today_fulfilled: todayFulfilled,
    this_month_period: `${fmtDate(new Date(start_month))} --- ${fmtDate(new Date(end_month))}`,
    this_fulfilled_month: monthFulfilled,
    this_month_daily_average: dailyAverage,
    this_month_projected_total: projectedTotal,
  };

  return summary;
}

function fmtDate(date) {
  const [year, month, day] = date.toISOString().replace(/T.*/, "").split("-");
  return [month, day, year].join("-");
}

async function sendMail(summary) {
  const transporter = createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: { user: process.env.SMTP_EMAIL, pass: process.env.SMTP_PASSWORD },
  });

  const now = new Date();

  const res = await transporter.sendMail({
    from: `"Livo Dev" <${process.env.SMTP_EMAIL}>`,
    to: process.env.EMAIL_RECIPIENTS,
    subject: `LIVO Summary ${fmtDate(now)}`,
    text: Object.entries(summary)
      .map(([key, value]) => `${key.replace(/_/g, " ")}: ${value}`)
      .join("\n"),
  });

  console.log(res.messageId);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
