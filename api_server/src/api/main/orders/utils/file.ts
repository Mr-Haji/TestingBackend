import { COUNTRY_CODE } from "@config/linked/constants";
import assert from "assert";
import xlsx from "node-xlsx";
import { IOrder } from "../../../../config/linked/types/order";
import { DocumentClient } from "@defs/utils";

export const parseFileOrders = (file: any) => {
  const ext = file.originalname.split(".").slice(-1)[0];
  switch (ext) {
    case "xlsx":
      return parseExcel(file.buffer);
    default:
      throw new Error(`Unexpected extension ${ext}`);
  }
};

function parseExcel(buffer: any) {
  const sheets = xlsx.parse(buffer);
  const orders = [];
  const fields: any = {};
  for (const sheet of sheets) {
    let [head, ...rows] = sheet.data;
    rows = rows.filter(row => row.length);
    head.forEach((column, i) => {
      fields[translateLabel((column as string).toLowerCase())] = i;
    });

    for (const row of rows as any[]) {
      const order = {
        desired_date: row[fields["desired_date"]] ?? "",
        cost: row[fields["cost"]],
        products: formatProducts(row[fields["products"]]),
        comment: row[fields["comment"]],
        target: {
          name: row[fields["name"]],
          phone: formatPhone(row[fields["phone"]]),
          city: row[fields["city"]],
          address: row[fields["address"]],
        },
        forceProducts: true,
        variableProducts: /oui/i.test(row[fields["upsell"]]),
      };
      orders.push(order);
    }
  }
  return orders;
}

function formatProducts(string: string | number) {
  string = string + "";
  const lines = string.split(/[;\n]/).filter(line => line);
  const products = [];
  for (const line of lines) {
    let [name, quantity] = line.split("=").map(line => line.trim());
    products.push({ product_id: name, quantity: +quantity || 1 });
  }
  return products;
}

function formatPhone(phone: string) {
  if (COUNTRY_CODE !== "212") return phone;
  phone = phone + "";
  if (!phone.startsWith("0")) phone = "0" + phone;
  return phone;
}

function translateLabel(label: string) {
  switch (label) {
    case "date souhaitee":
      return "desired_date";
    case "date souhaitée":
      return "desired_date";
    case "telephone":
      return "phone";
    case "téléphone":
      return "phone";
    case "prix":
      return "cost";
    case "nom":
      return "name";
    case "ville":
      return "city";
    case "adresse":
      return "address";
    case "commentaire":
      return "comment";
    case "produits":
      return "products";
    case "statut":
      return "status";
    default:
      return label;
  }
}

export function ordersToXls(
  orders: Array<{
    _id: string;
    status: string;
    client: DocumentClient;
    target: IOrder["target"];
    products: IOrder["products"];
    cost: IOrder["cost"];
    last_message?: string;
    desired_date?: string;
    creation_date?: string;
    updated_date?: string;
  }>
) {
  const data: (string | undefined)[][] = [
    [
      "id",
      "status",
      "store",
      "name",
      "phone",
      "city",
      "address",
      "products",
      "cost",
      "last message",
      "desired_date",
      "created date",
      "updated date",
    ],
  ];

  for (const order of orders) {
    assert(order.target); // precautionary measure
    assert(order.products); // precautionary measure
    data.push([
      order._id,
      order.status,
      order.client.brand.name,
      order.target.name,
      order.target.phone,
      order.target.city,
      order.target.address,
      order.products.map(prod => `${prod.product.name} (${prod.quantity})`).join(", "),
      order.cost + "",
      order.last_message || "",
      order.desired_date || "",
      order.creation_date || "",
      order.updated_date || "",
    ]);
  }

  const buffer = xlsx.build([
    {
      name: "orders",
      data,
      options: {
        "!cols": [
          { wch: 15 },
          { wch: 15 },
          { wch: 20 },
          { wch: 15 },
          { wch: 15 },
          { wch: 15 },
          { wch: 15 },
          { wch: 15 },
          { wch: 15 },
          { wch: 15 },
        ],
      },
    },
  ]);

  return buffer;
}
