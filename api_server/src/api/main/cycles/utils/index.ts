import { IClient } from "@defs/client";
import { ICycle } from "@defs/cycle";
import { IPayment } from "@defs/payment";
import { ISession } from "@defs/session";
import Cycle from "@models/Cycle";
import Payment from "@models/Payment";
import { ClientSession, FilterQuery, Document } from "mongoose";
import { cycleType } from "@defs/cycle";
import { formatDate, getCycleClient, getCycleTenant, getListDeliverer, getListWarehouse, livoLogo } from "@config/utils/misc";
import Order from "@models/Order";
import assert from "assert";
import { IOrder } from "@defs/order";

export const getCurrentCycle = async (type: cycleType, args: string[], session?: ClientSession) => {
  const filter: FilterQuery<ICycle> = {};

  switch (type) {
    case "deliverer-to-warehouse":
      filter["from.account"] = "deliverer";
      filter["to.account"] = "warehouse";
      filter["from.deliverer._id"] = args[0];
      filter["to.warehouse._id"] = args[1];
      break;
    case "warehouse-to-admin":
      filter["from.account"] = "warehouse";
      filter["from.warehouse._id"] = args[0];
      filter["to.account"] = "admin";
      break;
    case "admin-to-client":
      filter["from.account"] = "admin";
      filter["to.client._id"] = args[0];
      filter["to.account"] = "client";
      break;
    case "admin-to-tenant":
      filter["from.account"] = "admin";
      filter["to.tenant._id"] = args[0];
      filter["to.account"] = "tenant";
      break;
    default:
      throw new Error(`unexpected cycle type`);
  }

  const existingCycle = await Cycle.findOne({ status: "active", ...filter });
  if (existingCycle) return existingCycle;

  if (filter["to.client._id"]) {
    filter["to.client"] = await getCycleClient(filter["to.client._id"]);
  }

  if (filter["to.tenant._id"]) {
    filter["to.tenant"] = await getCycleTenant(filter["to.tenant._id"]);
  }

  if (filter["from.warehouse._id"]) {
    filter["from.warehouse"] = await getListWarehouse(filter["from.warehouse._id"]);
  }

  if (filter["to.warehouse._id"]) {
    filter["to.warehouse"] = await getListWarehouse(filter["to.warehouse._id"]);
  }
  if (filter["from.deliverer._id"]) {
    filter["from.deliverer"] = await getListDeliverer(filter["from.deliverer._id"]);
  }

  return new Cycle({ status: "active", ...filter, api_version: 1 });
};

export const handlePaidCycle = async (cycle: ICycle & Document, session: ClientSession) => {
  if (cycle.from.account === "deliverer") {
    return; // no side effects
  }

  if (cycle.from.account === "warehouse") {
    // payments for order in that cycle
    const orderPayments = cycle.payments.filter(payment => payment.type === "order");

    // the order ids of those payments
    const order_ids = orderPayments.map(pay => pay.order!._id);

    // related cycles to clients dependant on those orders
    const cycles = await Cycle.find({
      payments: { $elemMatch: { type: "order", "order._id": { $in: order_ids } } },
      "to.account": "client",
    });

    // for each of those cycles, update cycle accordingly.
    for (const cycle of cycles) {
      cycle.payments = cycle.payments.map(payment => {
        if (order_ids.includes(payment.order?._id + "") && payment.type === "order") {
          chargeCyclePayment(cycle, payment);
        }
        return payment;
      });

      await cycle.save({ session });
    }

    // mark orders are earning_settled
    const { ok, n, nModified } = await Order.updateMany(
      { _id: { $in: order_ids } },
      { $set: { earning_settled: true } },
      { session }
    );
  }

  if (cycle.to.account === "client") {
    await transferCyclePayments(cycle, session);
    await handlePaidOrders(cycle, session);
  }

  if (cycle.to.account === "tenant") {
    return; // no side effects
  }
};

function chargeCyclePayment(cycle: ICycle & Document, payment: IPayment) {
  const { _id, amount, status, bonusable } = payment;
  if (status !== "pending") {
    // order refused would be fulfilled right away.
    console.warn(`Order payment description: ${payment.description} was ${status} before the warehouse sent the cycle`);
    return;
  }
  const sign = amount >= 0 ? "+" : "-";
  const alt_sign = amount >= 0 ? "-" : "+";

  cycle.pending -= amount;
  cycle.timeline.push(`pending => ${alt_sign} ${Math.abs(amount)} (${_id})`);

  if (bonusable) {
    cycle.bonus ??= 0;
    cycle.bonus += amount;

    if (cycle.bonus > -1) {
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount)} (${_id})`);
    }

    if (cycle.bonus < 0) {
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount - cycle.bonus)} (${_id})`);
      cycle.total += cycle.bonus;
      cycle.timeline.push(`total => ${sign} ${Math.abs(cycle.bonus)} (${_id})`);
      cycle.bonus = 0;
    }
  } else {
    cycle.total += amount;
    cycle.timeline.push(`total => ${sign} ${Math.abs(amount)} (${_id})`);
  }

  payment.status = "fulfilled";
  cycle.markModified("total");
  cycle.markModified("pending");
  cycle.markModified("payments");
}

async function transferCyclePayments(cycle: ICycle & Document, session: ClientSession) {
  const pendingPayments = cycle.payments.filter(pay => pay.status === "pending");
  const draftPayments = cycle.payments.filter(pay => pay.status === "draft");

  const leftOverBonus = cycle.bonus;
  if (!pendingPayments.length && !leftOverBonus) return;

  const [newCycle] = await Cycle.create([{ to: cycle.to, from: cycle.from, status: "active" }], { session });

  for (const payment of pendingPayments) {
    const { _id, amount } = payment;

    const sign = amount >= 0 ? "+" : "-";
    const alt_sign = amount >= 0 ? "-" : "+";

    cycle.payments = cycle.payments.filter(pay => pay._id !== _id);
    cycle.pending -= amount;
    cycle.timeline.push(`pending => ${alt_sign} ${Math.abs(amount)} (${_id}) (being transferred to cycle ${newCycle._id})`);

    newCycle.payments.push(payment);
    newCycle.pending += amount;
    newCycle.timeline.push(`pending => ${sign} ${Math.abs(amount)} (${_id}) (transferred from cycle ${cycle._id})`);
  }

  for (const payment of draftPayments) {
    cycle.payments = cycle.payments.filter(pay => pay._id !== payment._id);
    newCycle.payments.push(payment);
  }

  if (pendingPayments.length || draftPayments.length) {
    cycle.markModified("timeline");
    cycle.markModified("payments");
    newCycle.markModified("timeline");
    newCycle.markModified("payments");
  }

  if (cycle.bonus) {
    if (cycle.bonus < 0) {
      throw new Error("unexpected occurance, bonus below 0.");
    }

    const clearPayment = new Payment({
      status: "fulfilled",
      type: "other",
      description: "Clear leftover bonus",
      amount: -cycle.bonus,
      bonus: true,
    });
    const addPayment = new Payment({
      status: "fulfilled",
      type: "other",
      description: "Rollover Bonus from previous cycle",
      amount: cycle.bonus,
      bonus: true,
    });

    cycle.payments.push(clearPayment);
    newCycle.payments.push(addPayment);

    cycle.timeline.push(
      `bonus => - ${Math.abs(cycle.bonus)} (${clearPayment._id}) (being transferred to new cycle ${newCycle._id})`
    );

    newCycle.timeline.push(`bonus => + ${Math.abs(cycle.bonus)} (${addPayment._id}) (being transferred from cycle ${cycle._id})`);

    newCycle.bonus += cycle.bonus;
    cycle.bonus = 0;
  }

  await cycle.save({ session });
  await newCycle.save({ session });
}

export function addPaymentToCycle(cycle: ICycle & Document, payment: IPayment) {
  const { _id, amount, status, bonusable } = payment;
  const sign = amount >= 0 ? "+" : "-";

  if (status === "fulfilled" && !bonusable) {
    cycle.total += amount;
    cycle.timeline.push(`total => ${sign} ${Math.abs(amount)} (${_id})`);
  }

  // if (status === "pending" && !bonusable) {
  //   cycle.pending += amount;
  //   cycle.timeline.push(`pending => ${sign} ${Math.abs(amount)} (${_id})`);
  // }
  if (status === "pending") {
    cycle.pending += amount;
    cycle.timeline.push(`pending => ${sign} ${Math.abs(amount)} (${_id})`);
  }

  if (status === "fulfilled" && bonusable) {
    cycle.bonus ??= 0;
    cycle.bonus += amount;

    if (cycle.bonus > -1) {
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount)} (${_id})`);
    }

    if (cycle.bonus < 0) {
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount - cycle.bonus)} (${_id})`);
      cycle.total += cycle.bonus;
      cycle.timeline.push(`total => ${sign} ${Math.abs(cycle.bonus)} (${_id})`);
      cycle.bonus = 0;
    }
  }
  cycle.payments.push(payment);
}

async function handlePaidOrders(cycle: ICycle, session: ClientSession) {
  assert(cycle.to.account === "client");
  const paymentsForOrders = cycle.payments.filter(pay => pay.type === "order" && pay.order && pay.status === "fulfilled");
  const orderIds = paymentsForOrders.map(or => or.order!._id);
  const { ok, n, nModified } = await Order.updateMany(
    { _id: { $in: [...new Set(orderIds)] } },
    { $set: { payments_made: true } },
    { session }
  );
  if (!ok) return; // fail silently
}

export function formatBankNumber(value: string) {
  if (!value) {
    return value;
  }
  const clearValue = value.replace(/\D+/g, "");
  const nextValue = `${clearValue.slice(0, 3)} ${clearValue.slice(3, 6)} ${clearValue.slice(6, 22)} ${clearValue.slice(22, 24)}`;
  return nextValue.trim();
}

export async function getHtmlFromCycle(cycle: ICycle) {
  if (cycle.to.account !== "client") return `<html></html>`;
  const client = cycle.to.client;
  const ordersData = await getCycleOrdersSummary(cycle.payments, cycle.timeline);

  const orderCash = ordersData.reduce((sum, data) => (sum += data.cost), 0);
  const orderFees = ordersData.reduce((sum, data) => (sum += data.fees), 0);
  const { warehousingFees, pickupFees, transferFees, otherFees } = getOtherFees(cycle.payments, cycle.timeline);

  const totalFees = warehousingFees + pickupFees + transferFees + otherFees + orderFees;
  const netTotal = orderCash - totalFees;

  // <style>.h-screen{height:100vh}a,hr{color:inherit}progress,sub,sup{vertical-align:baseline}blockquote,body,dd,dl,fieldset,figure,h1,h2,h3,h4,h5,h6,hr,menu,ol,p,pre,ul{margin:0}dialog,fieldset,legend,menu,ol,ul{padding:0}.styled-table td,.styled-table th{padding:10px 3px}*,::after,::before{box-sizing:border-box;border:0 solid #e5e7eb;--tw-border-spacing-x:0;--tw-border-spacing-y:0;--tw-translate-x:0;--tw-translate-y:0;--tw-rotate:0;--tw-skew-x:0;--tw-skew-y:0;--tw-scale-x:1;--tw-scale-y:1;--tw-pan-x: ;--tw-pan-y: ;--tw-pinch-zoom: ;--tw-scroll-snap-strictness:proximity;--tw-gradient-from-position: ;--tw-gradient-via-position: ;--tw-gradient-to-position: ;--tw-ordinal: ;--tw-slashed-zero: ;--tw-numeric-figure: ;--tw-numeric-spacing: ;--tw-numeric-fraction: ;--tw-ring-inset: ;--tw-ring-offset-width:0px;--tw-ring-offset-color:#fff;--tw-ring-color:rgb(59 130 246 / 0.5);--tw-ring-offset-shadow:0 0 #0000;--tw-ring-shadow:0 0 #0000;--tw-shadow:0 0 #0000;--tw-shadow-colored:0 0 #0000;--tw-blur: ;--tw-brightness: ;--tw-contrast: ;--tw-grayscale: ;--tw-hue-rotate: ;--tw-invert: ;--tw-saturate: ;--tw-sepia: ;--tw-drop-shadow: ;--tw-backdrop-blur: ;--tw-backdrop-brightness: ;--tw-backdrop-contrast: ;--tw-backdrop-grayscale: ;--tw-backdrop-hue-rotate: ;--tw-backdrop-invert: ;--tw-backdrop-opacity: ;--tw-backdrop-saturate: ;--tw-backdrop-sepia: ;--tw-contain-size: ;--tw-contain-layout: ;--tw-contain-paint: ;--tw-contain-style: }::after,::before{--tw-content:''}:host,html{line-height:1.5;-webkit-text-size-adjust:100%;-moz-tab-size:4;tab-size:4;font-family:ui-sans-serif,system-ui,sans-serif,"Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol","Noto Color Emoji";font-feature-settings:normal;font-variation-settings:normal;-webkit-tap-highlight-color:transparent}body{line-height:inherit}hr{height:0;border-top-width:1px}abbr:where([title]){text-decoration:underline dotted}h1,h2,h3,h4,h5,h6{font-size:inherit;font-weight:inherit}a{text-decoration:inherit}b,strong{font-weight:bolder}code,kbd,pre,samp{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace;font-feature-settings:normal;font-variation-settings:normal;font-size:1em}small{font-size:80%}sub,sup{font-size:75%;line-height:0;position:relative}sub{bottom:-.25em}sup{top:-.5em}table{text-indent:0;border-color:inherit;border-collapse:collapse}button,input,optgroup,select,textarea{font-family:inherit;font-feature-settings:inherit;font-variation-settings:inherit;font-size:100%;font-weight:inherit;line-height:inherit;letter-spacing:inherit;color:inherit;margin:0;padding:0}button,select{text-transform:none}button,input:where([type=button]),input:where([type=reset]),input:where([type=submit]){-webkit-appearance:button;background-color:transparent;background-image:none}:-moz-focusring{outline:auto}:-moz-ui-invalid{box-shadow:none}::-webkit-inner-spin-button,::-webkit-outer-spin-button{height:auto}[type=search]{-webkit-appearance:textfield;outline-offset:-2px}::-webkit-search-decoration{-webkit-appearance:none}::-webkit-file-upload-button{-webkit-appearance:button;font:inherit}summary{display:list-item}menu,ol,ul{list-style:none}textarea{resize:vertical}input::placeholder,textarea::placeholder{opacity:1;color:#9ca3af}[role=button],button{cursor:pointer}:disabled{cursor:default}audio,canvas,embed,iframe,img,object,svg,video{display:block;vertical-align:middle}img,video{max-width:100%;height:auto}[hidden]{display:none}::backdrop{--tw-border-spacing-x:0;--tw-border-spacing-y:0;--tw-translate-x:0;--tw-translate-y:0;--tw-rotate:0;--tw-skew-x:0;--tw-skew-y:0;--tw-scale-x:1;--tw-scale-y:1;--tw-pan-x: ;--tw-pan-y: ;--tw-pinch-zoom: ;--tw-scroll-snap-strictness:proximity;--tw-gradient-from-position: ;--tw-gradient-via-position: ;--tw-gradient-to-position: ;--tw-ordinal: ;--tw-slashed-zero: ;--tw-numeric-figure: ;--tw-numeric-spacing: ;--tw-numeric-fraction: ;--tw-ring-inset: ;--tw-ring-offset-width:0px;--tw-ring-offset-color:#fff;--tw-ring-color:rgb(59 130 246 / 0.5);--tw-ring-offset-shadow:0 0 #0000;--tw-ring-shadow:0 0 #0000;--tw-shadow:0 0 #0000;--tw-shadow-colored:0 0 #0000;--tw-blur: ;--tw-brightness: ;--tw-contrast: ;--tw-grayscale: ;--tw-hue-rotate: ;--tw-invert: ;--tw-saturate: ;--tw-sepia: ;--tw-drop-shadow: ;--tw-backdrop-blur: ;--tw-backdrop-brightness: ;--tw-backdrop-contrast: ;--tw-backdrop-grayscale: ;--tw-backdrop-hue-rotate: ;--tw-backdrop-invert: ;--tw-backdrop-opacity: ;--tw-backdrop-saturate: ;--tw-backdrop-sepia: ;--tw-contain-size: ;--tw-contain-layout: ;--tw-contain-paint: ;--tw-contain-style: }.flex{display:flex}.table{display:table}.h-min{height:min-content}.w-\\[200px\\]{width:200px}.w-full{width:100%}.flex-1{flex:1 1 0%}.table-auto{table-layout:auto}.flex-col{flex-direction:column}.items-end{align-items:flex-end}.items-center{align-items:center}.justify-between{justify-content:space-between}.gap-y-\\[30px\\]{row-gap:30px}.gap-y-\\[40px\\]{row-gap:40px}.overflow-hidden{overflow:hidden}.rounded-lg{border-radius:.5rem}.bg-gray-100{--tw-bg-opacity:1;background-color:rgb(243 244 246 / var(--tw-bg-opacity))}.bg-gray-50{--tw-bg-opacity:1;background-color:rgb(249 250 251 / var(--tw-bg-opacity))}.px-\\[60px\\]{padding-left:60px;padding-right:60px}.px-\\[70px\\]{padding-left:70px;padding-right:70px}.py-\\[20px\\]{padding-top:20px;padding-bottom:20px}.pb-\\[100px\\]{padding-bottom:100px}.pl-\\[10px\\]{padding-left:10px}.text-right{text-align:right}.text-3xl{font-size:1.875rem;line-height:2.25rem}.font-bold{font-weight:700}.font-semibold{font-weight:600}.opacity-50{opacity:.5}p,td{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen,Ubuntu,Cantarell,"Open Sans","Helvetica Neue",sans-serif}.styled-table td.data,.styled-table tr.data td{border-bottom:1px solid #f3f3f3}.styled-table td{text-align:center}</style>

  return `
<html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <script src="https://cdn.tailwindcss.com"></script>
    <title>cycle-${cycle._id}summary.pdf</title>
    <style>.styled-table td,.styled-table th{padding:10px 3px}@tailwind base;@tailwind components;@tailwind utilities;p,td{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen,Ubuntu,Cantarell,"Open Sans","Helvetica Neue",sans-serif}.styled-table td.data,.styled-table tr.data td{border-bottom:1px solid #f3f3f3}.styled-table td{text-align:center}</style>
  </head>
  <body>
    <div class="flex flex-col gap-y-[40px] h-screen">
      <div class="flex items-center justify-between bg-gray-50 px-[60px] py-[20px]">
        <img src="${livoLogo}" class="h-min w-[200px]" />
        <div>
          <table>
            <tbody>
              <tr>
                <td class="text-right opacity-50">Client:</td>
                <td class="pl-[10px] font-semibold">${client.brand.name}</td>
              </tr>
              <tr>
                <td class="text-right opacity-50">Telephone:</td>
                <td class="pl-[10px] font-semibold">${client.user.phone}</td>
              </tr>
              <tr>
                <td class="text-right opacity-50">Banque:</td>
                <td class="pl-[10px] font-semibold">${client.bank.name}</td>
              </tr>
              <tr>
                <td class="text-right opacity-50">RIB:</td>
                <td class="pl-[10px] font-semibold">${formatBankNumber(client.bank.number)}</td>
              </tr>
              <tr>
                <td class="text-right opacity-50">Nombre de colis:</td>
                <td class="pl-[10px] font-semibold">${ordersData.length}</td>
              </tr>
              <tr>
                <td class="text-right opacity-50">Date:</td>
                <td class="pl-[10px] font-semibold">${formatDate(new Date())}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="flex flex-1 flex-col gap-y-[30px] px-[70px]">
        <div class="flex items-center justify-between">
          <div class="flex flex-col">
            <p class="opacity-50">ID Paiement:</p>
            <p class="text-3xl font-semibold">${cycle._id}</p>
          </div>
        </div>
        <table class="styled-table table w-full table-auto overflow-hidden rounded-lg">
          <thead>
            <tr class="bg-gray-100">
              <th></th>
              <th>ID</th>
              <th>Telephone</th>
              <th>Ville</th>
              <th>Statut</th>
              <th>CRBT</th>
              <th>Frais</th>
            </tr>
          </thead>
          <tbody>
          ${ordersData
            .map(
              (data, i) =>
                `<tr class="data">
              <td>${i}</td>
              <td>${data._id}</td>
              <td>${data.phone}</td>
              <td>${data.city}</td>
              <td>${data.status}</td>
              <td>${data.cost} DH</td>
              <td>${data.fees} DH</td>
            </tr>`
            )
            .join("")}
            <tr>
              <td colspan="5"></td>
              <td class="data"><b>Total Brut</b></td>
              <td class="data"><b>${orderCash} DH</b></td>
            </tr>
            <tr>
              <td colspan="5"></td>
              <td class="data">Frais Livraisons</td>
              <td class="data">${orderFees} DH</td>
            </tr>
            <tr>
              <td colspan="5"></td>
              <td class="data">Frais Entrepot</td>
              <td class="data">${warehousingFees} DH</td>
            </tr>
            <tr>
              <td colspan="5"></td>
              <td class="data">Frais Ramassages/Emballages</td>
              <td class="data">${pickupFees} DH</td>
            </tr>
            <tr>
              <td colspan="5"></td>
              <td class="data">Frais Transfers</td>
              <td class="data">${transferFees} DH</td>
            </tr>
            <tr>
              <td colspan="5"></td>
              <td class="data">Autres Frais</td>
              <td class="data">${otherFees} DH</td>
            </tr>
            <tr>
              <td colspan="5"></td>
              <td class="data"><b>Total Frais</b></td>
              <td class="data"><b>${totalFees} DH</b></td>
            </tr>
            <tr>
              <td colspan="5"></td>
              <td class="data"><b>Total Net</b></td>
              <td class="data"><b>${netTotal} DH</b></td>
            </tr>
          </tbody>
        </table>
        <div class="flex justify-between items-end flex-1 pb-[100px]">
          <p class="font-bold">Cachet et/ou signature societe</p>
          <p class="font-bold">Cachet et/ou signature client</p>
        </div>
      </div>
    </div>
  </body>
</html>
`;
}

function extractAmount(entry: string): number {
  // Regular expression to capture just the amount (number)
  const match = entry.match(/[+-]?\s*(\d+)/);

  if (match) {
    const amount = parseInt(match[1], 10); // Extract and parse the amount
    return amount;
  } else {
    return 0;
  }
}

async function getCycleOrdersSummary(payments: IPayment[], timeline: ICycle["timeline"]) {
  const order_ids = payments.filter(pay => pay.type === "order").map(pay => pay.order!._id);
  const orders: IOrder[] = await Order.find({ _id: { $in: order_ids } }, "cost status target.phone target.city").lean();

  const ordersData: { [_id: string]: { _id: string; phone: string; city: string; status: string; cost: number; fees: number } } =
    {};

  for (const payment of payments) {
    if (payment.type !== "order") continue;
    const order_id = payment.order._id;
    const order = orders.find(or => or._id === order_id);

    ordersData[order_id] ??= {
      _id: order_id,
      phone: order?.target.phone || "-",
      city: order?.target.city || "-",
      status: order?.status || "unknown",
      cost: 0,
      fees: 0,
    };

    const timelineEntries = timeline.filter(entry => entry.includes(payment._id));
    for (const entry of timelineEntries) {
      const isApplied = entry.includes("total");
      if (!isApplied) continue;

      const sign = entry.includes("-") ? -1 : 1;
      const amount = extractAmount(entry);

      if (sign === -1) {
        ordersData[order_id].fees += amount;
      } else {
        ordersData[order_id].cost += amount;
      }
    }
  }

  return Object.values(ordersData);
}

function getOtherFees(payments: IPayment[], timeline: ICycle["timeline"]) {
  let warehousingFees = 0;
  let transferFees = 0;
  let pickupFees = 0;
  let otherFees = 0;

  for (const payment of payments) {
    if (payment.status !== "fulfilled") continue;
    if (payment.type === "order") continue;

    const timelineEntries = timeline.filter(entry => entry.includes(payment._id));
    for (const entry of timelineEntries) {
      const isApplied = entry.includes("total");
      if (!isApplied) continue;

      const sign = entry.includes("+") ? 1 : -1;
      const amount = extractAmount(entry);

      if (payment.type === "warehousing") {
        warehousingFees -= sign * amount; // negative should increase fees
      }
      if (payment.type === "transfer") {
        transferFees -= sign * amount; // negative should increase fees
      }
      if (payment.type === "pickup") {
        pickupFees -= sign * amount; // negative should increase fees
      }
      if (payment.type === "other") {
        otherFees -= sign * amount; // negative should increase fees
      }
    }
  }

  return {
    warehousingFees,
    transferFees,
    pickupFees,
    otherFees,
  };
}
