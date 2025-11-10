import { livoLogo } from "@config/utils/misc";
import { IItem } from "@defs/item";
import { OrderSlot, StickerSlot } from "@defs/utils";
import Item from "@models/Item";
import { toDataURL } from "qrcode";
import User from "../../../../config/linked/models/User";
import { IClient } from "../../../../config/linked/types/client";
import assert from "assert";
import { IOrder } from "../../../../config/linked/types/order";
import Order from "../../../../config/linked/models/Order";
import ClientError from "../../../../config/linked/errors/ClientError";
import { internalFetch } from "../../../../config/linked/utils";
import { reqUser } from "../../../../config/linked/types/request";
import { FilterQuery } from "mongoose";
import escapeHtml from "escape-html";
import { minify } from "html-minifier";
import { IUser } from "@defs/user";

export const getStickerHtml = async (slots: StickerSlot[]) => {
  const item_ids = slots.filter(slot => !!slot) as string[];
  const items = await Item.find({ _id: { $in: item_ids } }).lean();

  // const client_brands = await getClientsBrands(items);

  const client_info = await getClientInfo(items, true);

  const cards: string[] = [];
  for (const slot of slots) {
    cards.push(await getSlotCard(slot, items, client_info));
  }

  return `<html>
  <head>
      <title>Item Cards</title>
      <style>
      html {
        box-sizing: border-box;
        font-size: 14px;
        font-family: "Nunito", Arial, Helvetica, sans-serif;
      }
      
      @page { margin: 0; }
      
      * {
        -webkit-print-color-adjust: exact !important;   /* Chrome, Safari, Edge */
        color-adjust: exact !important;                 /*Firefox*/
      }
      
      *, *:before, *:after {
        box-sizing: inherit;
      }
      
      body, h1, h2, h3, h4, h5, h6, p, ol, ul {
        margin: 0;
        padding: 0;
        font-weight: normal;
      }
      
      ol, ul {
        list-style: none;
      }
      
      img {
        max-width: 100%;
        height: auto;
      }

      .grid {
        display: grid;
        grid-template-columns: auto auto auto;
        background-color: #ffffff;
        margin: 0;
        padding: 0;
        float: left;
      }

      .card {
        width: calc(100vw / 3);
        height: calc(100vh / 7);
        padding: 10px;
        // background-color: rgba(254, 243, 199, 1);
        text-align: center;
      }

      .row {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        width: 100%;
      }
      
      .column {
        display: flex;
        flex-direction: column;
        flex-basis: 100%;
        flex: 1;
      }

      .ticket-container {
        position: relative;
      }

      .details-column {
        position: absolute;
        transform: rotate(-90deg);
        left: -24px;
        top: 21%;
      }

      .qr-image-column {
        display: block;
      }

      .logo {
        width: auto;
        max-width: 93px;
        height: 29px;
        padding-bottom: 2mm;
        margin-left: auto;
        margin-right: auto;
      }

      .brand-img, .product-img {
        width: 15mm;
        height: 15mm;
      }

      .qr-img {
        width: 31mm;
        height: 31mm;
      }
      
      .brand-name {
        border-radius: 9999px;
        background-color: #F1F5F9;
        margin-top: 2mm;
        padding: 0.5mm 0;
      }

      .product-name, .qr-code {
        margin-top: 1mm;
      }

      .product-name, .brand-name, .qr-code {
        width: 31mm;
        white-space: nowrap;
        overflow: hidden !important;
        text-overflow: ellipsis;
      }

      </style>
  </head>
  <body>
  <div class="grid">
  ${cards.join("\n")}
  </div>
  </body>
</html>`;
};

export const getOrdersHtml = async (slots: OrderSlot[]) => {
  const order_ids = slots.filter(slot => !!slot).map(slot => slot!.order_id) as string[];
  const orders: IOrder[] = await Order.find({ _id: { $in: order_ids } }, "client products target cost").lean();
  const client_info = await getClientInfo(orders);

  const cards: string[] = [];
  for (const slot of slots) {
    cards.push(await getOrderSlotCard(slot, orders, client_info));
  }

  return `<html>
  <head>
      <title>Order Cards</title>
      <style>
      html {
        box-sizing: border-box;
        font-size: 14px;
        font-family: "Nunito", Arial, Helvetica, sans-serif;
      }
      
      @page { margin: 0; }
      
      * {
        -webkit-print-color-adjust: exact !important;   /* Chrome, Safari, Edge */
        color-adjust: exact !important;                 /*Firefox*/
      }
      
      *, *:before, *:after {
        box-sizing: inherit;
      }
      
      body, h1, h2, h3, h4, h5, h6, p, ol, ul {
        margin: 0;
        padding: 0;
        font-weight: normal;
      }
      
      ol, ul {
        list-style: none;
      }
      
      img {
        max-width: 100%;
        height: auto;
      }

      .grid {
        display: grid;
        grid-template-columns: auto auto auto;
        background-color: #ffffff;
        margin: 0;
        padding: 0;
        float: left;
      }

      .card {
        width: calc(100vw / 3);
        height: calc(100vh / 4);
        padding: 10px;
        // background-color: rgba(254, 243, 199, 1);
        text-align: center;
        // border: solid 1px #000;
        overflow: hidden;
      }  
      .flex {
          display: flex;
      }
      .section {
        padding: 5px 3px;
        // border: 1px solid #f3f3f3;
        column-gap: 4px;
        max-height: 40px; 
        overflow: hidden;
        whitespace: nowrap;
        text-overflow: ellipsis;
        row-gap: 4px;
        gap: 4px;
        margin: 3px 0;
      }
      .justify-between {
        justify-content: space-between;
      }
      .items-center{
        align-items: center;
       }
      .text-left {
        text-align: left;
      }
       .text-right {
        text-align: right;
      }
      .flex-col{
        flex-direction: column;
      }
      .flex-1 {
        flex: 1;
      }
      .text-sm{
        font-size:13px;
      }
      .text-lg{
        font-size:18px;
      }
      .text-gray-500 {
        color: #c3c3c3;
      }
      .font-medium{
        font-weight: 500;
      }
       .logo {
          width: 80px;
          height: auto;
        }
        .hidden {
          // display: none;
        }
      </style>
  </head>
  <body>
  <div class="grid">
  ${cards.join("\n")}
  </div>
  </body>
</html>`;
};

export const getSlotCard = async (
  slot: StickerSlot,
  items: IItem[],
  clients_info: { [key: string]: { brand: IClient["brand"]; tenant: IClient["tenant"] } }
) => {
  if (!slot) return `<div class="card"></div>`;
  const foundItem = items.find(it => it._id === slot);
  if (!foundItem) return `<div class="card">404</div>`;
  const qr = await toDataURL(foundItem._id, {
    margin: 0,
    width: 150,
  });

  const image = await (async () => {
    const foundItemClient = clients_info[foundItem.client._id];
    if (foundItemClient.tenant) return await getTenantLogo(foundItemClient.tenant._id);
    else return livoLogo;
  })();

  //   return `<div class="card">
  //   <div class="row">
  //       <div class="column">
  //           <img src="${image}" class="logo" />
  //           <div class="row">
  //               <div class="column">
  //                   <img class="brand-img" src="${imgSrc(clients_info[foundItem.client._id].brand.image)}" />
  //               </div>
  //               <div class="column">
  //                   <img class="product-img" src="${imgSrc(foundItem.product.image)}" />
  //               </div>
  //           </div>
  //           <div class="brand-name">${clients_info[foundItem.client._id].brand.name}</div>
  //           <div class="product-name">${foundItem.product.name}</div>
  //       </div>
  //       <div style="width:2mm"></div>
  //       <div class="column">
  //           <img src="${qr}" class="qr-img" />
  //           <div class="qr-code">${foundItem._id}</div>
  //       </div>
  //   </div>
  // </div>`;
  // remove image
  return `<div class="card">
<div class="row ticket-container">
    <div class="details-column">
        <div class="qr-code">${foundItem._id}</div>
        <div class="brand-name">${clients_info[foundItem.client._id].brand.name}</div>
        <div class="product-name">${foundItem.product.name}</div>
    </div>
    <div style="width:5mm"></div>
    <div class="column qr-image-column">
        <img src="${qr}" class="qr-img" />
    </div>
</div>
</div>`;
};

async function getOrderSlotCard(
  slot: OrderSlot,
  orders: IOrder[],
  clients_info: { [key: string]: { brand: IClient["brand"]; tenant: IClient["tenant"] } }
) {
  if (!slot) return `<div class="card"></div>`;
  const foundOrder = orders.find(or => or._id === slot.order_id);
  if (!foundOrder) return `<div class="card">404</div>`;

  const image = await (async () => {
    const foundItemClient = clients_info[foundOrder.client._id];
    if (foundItemClient.tenant) return await getTenantLogo(foundItemClient.tenant._id);
    else return livoLogo;
  })();

  return `<div class="card">
  <div class="flex flex-col">
    <div class="flex section justify-between items-center text-center">
      <div class="flex justify-start text-left flex-col">
        <div class="text-gray-500 text-sm hidden">Commande:</div>
        <div class="font-medium">${foundOrder._id}</div>
      </div>
      <div class="logo">
        <img src="${image}"/>
      </div>
    </div>
    <div class="flex justify-between section text-left">
      <div class="flex flex-col">
        <div class="text-gray-500 text-sm hidden">Address:</div>
        <div class="font-medium">${foundOrder.target.address}, ${foundOrder.target.city}</div>
      </div>
    </div>
    <div class="flex section justify-between text-left">
      <div class="flex flex-col">
        <div class="text-gray-500 text-sm hidden">Client: </div>
        <div class="font-medium text-lg">${foundOrder.target.name} (${foundOrder.target.phone})</div>
      </div>
    </div>
    <div class="flex section justify-between text-left">
      <div class="flex flex-col">
        <div class="text-gray-500 text-sm hidden">Produits: </div>
        <div>${foundOrder.products.map(pr => `${pr.product.name} (x${pr.quantity})`).join(", ")}</div>
      </div>
    </div>
    ${slot.items?.length
        ? `<div class="flex section justify-between text-left">
    <div class="flex flex-col">
      <div class="text-gray-500 text-sm hidden">Articles: </div>
      <div>${slot.items.join(", ")}</div>
    </div>
  </div>`
        : ""
    }
    <div class="flex section justify-between text-left">
      <div class="flex flex-col">
        <div class="text-gray-500 text-sm hidden">Cost: </div>
        <div class="text-lg">${foundOrder.cost} MAD</div>
      </div>
    </div>
  </div>
</div>`;
}

export const getOrdersHtml2 = async (slots: OrderSlot[], user: reqUser, gridType = "a4", variant?: string) => {
  const order_ids = slots.filter(slot => !!slot).map(slot => slot!.order_id) as string[];

  const filter: FilterQuery<IOrder> = { _id: { $in: order_ids } };
  if (user.role === "client") filter["client._id"] = user.client._id;

  const orders: IOrder[] = await Order.find(filter, undefined, {
    projection: {
      client: 1,
      replacing_order: 1,
      products: 1,
      target: 1,
      cost: 1,
      timestamps: 1,
      warehouse: 1,
      locked_items: 1,
      messages: { $slice: -1 },
    },
  }).lean();

  const client_info = await getClientInfo(orders);

  const cards: string[] = [];

  const seperatorCount = gridType === "single" ? 1 : gridType === "4x4" ? 4 : 9;

  if (user.role === "warehouse") variant ??= "warehouse";

  for (let i = 0; i < slots.length; i++) {
    const isNewRow = i % seperatorCount === 0;

    let cardHtml = await getOrderSlotCard2(slots[i], orders, client_info, variant);
    if (!isNewRow) cardHtml = cardHtml.replace("is-seperator", "");

    cards.push(cardHtml);
  }

  const gridParams = (() => {
    if (gridType === "single") {
      return {
        pageHeight: `auto`,
        pageWidth: "8cm",
        cardWidth: "auto",
        cardHeight: "8cm",
        gridColumns: "8cm",
        gridRows: "8cm",
      };
    }
    if (gridType === "4x4") {
      return {
        pageHeight: "auto",
        pageWidth: "16cm",
        cardWidth: "auto",
        cardHeight: "8cm",
        gridColumns: "8cm 8cm",
        gridRows: "8cm 8cm",
      };
    }
    return {
      pageHeight: "29.7cm",
      pageWidth: "21cm",
      cardWidth: "calc(21cm / 3)",
      cardHeight: "calc(29.7cm / 3)",
      gridColumns: "auto auto auto",
      gridRows: "max-content",
    };
  })();

  return minify(
    `<html>
  <head>
      <title>Commandes LIVO</title>
      <style>
      html {
        box-sizing: border-box;
        font-size: 14px;
        font-family: "Nunito", Arial, Helvetica, sans-serif;
      }
      
      @page { margin: 0; }

      * {
        -webkit-print-color-adjust: exact !important;   /* Chrome, Safari, Edge */
        color-adjust: exact !important;                 /*Firefox*/
      }

      .grid {
        display: grid;
        grid-template-columns: ${gridParams.gridColumns};
        grid-template-rows: ${gridParams.gridRows};
        height: ${gridParams.pageHeight};
        width: ${gridParams.pageWidth};
        margin: 0;
        padding: 0;
      }

      /*
      .is-seperator{
        page-break-before: always;
      }
      */
     
      .card {
        height: ${gridParams.cardHeight};
        min-height: ${gridParams.cardHeight};
        max-height: ${gridParams.cardHeight};
        width: ${gridParams.cardWidth};
        overflow: hidden;
        padding: 3px 1px;
      }

      *, :after, :before {
        box-sizing: border-box;
        border: 0 solid #e5e7eb;
      }
      
      :after, :before {
        --tw-content: "";
      }
      
      :host, html {
        -webkit-text-size-adjust: 100%;
        font-feature-settings: normal;
        font-variation-settings: normal;
        tab-size: 4;
        -webkit-tap-highlight-color: transparent;
        font-family: ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji;
        line-height: 1.5;
      }
      
      body {
        line-height: inherit;
        margin: 0;
      }
      
      hr {
        color: inherit;
        border-top-width: 1px;
        height: 0;
      }
      
      abbr:where([title]) {
        -webkit-text-decoration: underline dotted;
        text-decoration: underline dotted;
      }
      
      h1, h2, h3, h4, h5, h6 {
        font-size: inherit;
        font-weight: inherit;
      }
      
      a {
        color: inherit;
        -webkit-text-decoration: inherit;
        text-decoration: inherit;
      }
      
      b, strong {
        font-weight: bolder;
      }
      
      code, kbd, pre, samp {
        font-feature-settings: normal;
        font-variation-settings: normal;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace;
        font-size: 1em;
      }
      
      small {
        font-size: 80%;
      }
      
      sub, sup {
        vertical-align: baseline;
        font-size: 75%;
        line-height: 0;
        position: relative;
      }
      
      sub {
        bottom: -.25em;
      }
      
      sup {
        top: -.5em;
      }
      
      table {
        border-collapse: collapse;
        border-color: inherit;
        text-indent: 0;
      }
      
      button, input, optgroup, select, textarea {
        color: inherit;
        font-feature-settings: inherit;
        font-variation-settings: inherit;
        font-family: inherit;
        font-size: 100%;
        font-weight: inherit;
        line-height: inherit;
        margin: 0;
        padding: 0;
      }
      
      button, select {
        text-transform: none;
      }
      
      [type="button"], [type="reset"], [type="submit"], button {
        -webkit-appearance: button;
        background-color: #0000;
        background-image: none;
      }
      
      :-moz-focusring {
        outline: auto;
      }
      
      :-moz-ui-invalid {
        box-shadow: none;
      }
      
      progress {
        vertical-align: baseline;
      }
      
      ::-webkit-inner-spin-button {
        height: auto;
      }
      
      ::-webkit-outer-spin-button {
        height: auto;
      }
      
      [type="search"] {
        -webkit-appearance: textfield;
        outline-offset: -2px;
      }
      
      ::-webkit-search-decoration {
        -webkit-appearance: none;
      }
      
      ::-webkit-file-upload-button {
        -webkit-appearance: button;
        font: inherit;
      }
      
      summary {
        display: list-item;
      }
      
      blockquote, dd, dl, figure, h1, h2, h3, h4, h5, h6, hr, p, pre, fieldset {
        margin: 0;
      }
      
      fieldset, legend {
        padding: 0;
      }
      
      menu, ol, ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      
      dialog {
        padding: 0;
      }
      
      textarea {
        resize: vertical;
      }
      
      input::placeholder, textarea::placeholder {
        color: #9ca3af;
        opacity: 1;
      }
      
      [role="button"], button {
        cursor: pointer;
      }
      
      :disabled {
        cursor: default;
      }
      
      audio, canvas, embed, iframe, img, object, svg, video {
        vertical-align: middle;
        display: block;
      }
      
      img, video {
        max-width: 100%;
        height: auto;
      }
      
      [hidden] {
        display: none;
      }
      
      *, :after, :before, ::backdrop {
        --tw-border-spacing-x: 0;
        --tw-border-spacing-y: 0;
        --tw-translate-x: 0;
        --tw-translate-y: 0;
        --tw-rotate: 0;
        --tw-skew-x: 0;
        --tw-skew-y: 0;
        --tw-scale-x: 1;
        --tw-scale-y: 1;
        --tw-pan-x: ;
        --tw-pan-y: ;
        --tw-pinch-zoom: ;
        --tw-scroll-snap-strictness: proximity;
        --tw-gradient-from-position: ;
        --tw-gradient-via-position: ;
        --tw-gradient-to-position: ;
        --tw-ordinal: ;
        --tw-slashed-zero: ;
        --tw-numeric-figure: ;
        --tw-numeric-spacing: ;
        --tw-numeric-fraction: ;
        --tw-ring-inset: ;
        --tw-ring-offset-width: 0px;
        --tw-ring-offset-color: #fff;
        --tw-ring-color: #3b82f680;
        --tw-ring-offset-shadow: 0 0 #0000;
        --tw-ring-shadow: 0 0 #0000;
        --tw-shadow: 0 0 #0000;
        --tw-shadow-colored: 0 0 #0000;
        --tw-blur: ;
        --tw-brightness: ;
        --tw-contrast: ;
        --tw-grayscale: ;
        --tw-hue-rotate: ;
        --tw-invert: ;
        --tw-saturate: ;
        --tw-sepia: ;
        --tw-drop-shadow: ;
        --tw-backdrop-blur: ;
        --tw-backdrop-brightness: ;
        --tw-backdrop-contrast: ;
        --tw-backdrop-grayscale: ;
        --tw-backdrop-hue-rotate: ;
        --tw-backdrop-invert: ;
        --tw-backdrop-opacity: ;
        --tw-backdrop-saturate: ;
        --tw-backdrop-sepia: ;
      }
      
      .absolute {
        position: absolute;
      }
      
      .relative {
        position: relative;
      }
      
      .bottom-0 {
        bottom: 0;
      }
      
      .left-0 {
        left: 0;
      }
      
      .right-1 {
        right: .25rem;
      }
      
      .flex {
        display: flex;
      }
      
      .h-6 {
        height: 1.5rem;
      }
      
      .h-\[15px\] {
        height: 15px;
      }
      
      .w-6 {
        width: 1.5rem;
      }
      
      .flex-1 {
        flex: 1;
      }
      
      .flex-col {
        flex-direction: column;
      }
      
      .flex-wrap {
        flex-wrap: wrap;
      }

      .flex-shrink-1 {
        flex-shrink: 1;
      }

      .flex-shrink-0 {
        flex-shrink: 0;
      }

      .flex-grow-1 {
        flex-grow: 1;
      }
      
      .items-end {
        align-items: flex-end;
      }
      
      .items-center {
        align-items: center;
      }
      
      .justify-between {
        justify-content: space-between;
      }
      .justify-end {
        justify-content: end;
      }

      .justify-center {
        justify-content: center
      }
      
      .gap-x-1 {
        column-gap: .25rem;
      }
      
      .gap-x-2 {
        column-gap: .5rem;
      }
      
      .gap-y-2 {
        row-gap: .5rem;
      }
      
      .border {
        border-width: 1px;
      }
      
      .border-2 {
        border-width: 2px;
      }
      
      .border-solid {
        border-style: solid;
      }
      
      .border-dashed {
        border-style: dashed;
      }
      
      .border-gray-300 {
        --tw-border-opacity: 1;
        border-color: rgb(209 213 219 / var(--tw-border-opacity));
      }
      
      .bg-white\/70 {
        background-color: #ffffffb3;
      }
      
      .p-1 {
        padding: .25rem;
      }
      
      .p-2 {
        padding: .5rem;
      }
      
      .text-center {
        text-align: center;
      }
      
      .\!text-base {
        font-size: 1rem !important;
        line-height: 1.5rem !important;
      }
      
      .text-sm {
        font-size: .875rem;
        line-height: 1.25rem;
      }
      
      .text-xs {
        font-size: .75rem;
        line-height: 1rem;
      }
      
      .font-medium {
        font-weight: 500;
      }

      .font-weight-600 {
        font-weight: 600;
      }

      .ellipsis {
        display: inline-block;
        max-width: 100px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        vertical-align: top;
      }

      .margin-left {
        margin-left: 5px;
      }

      .grid-container {
        display: grid;
        grid-template-columns: repeat(4, 20px);
        grid-template-rows: repeat(5, 15px);
        gap: 1px;
        margin-bottom: 4px;
      }

      .grid-item-title {
        width: 20px;
        height: 15px;
        font-weight: 600;
      }

      .grid-item {
        width: 20px;
        height: 15px;
        border: solid 1px black;
      }

      .italic {
        font-style: italic;
      }
      
      .text-gray-400 {
        --tw-text-opacity: 1;
        color: rgb(156 163 175 / var(--tw-text-opacity));
      }
      
      .text-gray-600 {
        --tw-text-opacity: 1;
        color: rgb(75 85 99 / var(--tw-text-opacity));
      }

      .text-yellow-500 {
        color: rgb(234 179 8);
      }

      .object-contain{
        object-fit: contain;
      }
      .line-through{
        text-decoration-line: line-through;
      }
      .underline{
        text-decoration: underline;
      }

      .client-details-container {
        display: flex;
        justify-content: center;
        gap: 10px; /* Adds space between the two items */
        overflow: hidden; /* Prevents overflow */
        white-space: nowrap; /* Ensures everything stays in one line */
      }

      .client-details-item {
        display: flex;
        flex-shrink: 1; /* Allows shrinking if needed */
        min-width: 0; /* Required for text truncation */
      }

      .client-details-label {
        font-weight: 600;
        --tw-text-opacity: 1;
        color: rgb(75 85 99 / var(--tw-text-opacity));
        flex-shrink: 0; /* Prevents label from shrinking */
      }

      .client-details-value {
        --tw-text-opacity: 1;
        color: rgb(75 85 99 / var(--tw-text-opacity));
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        flex: 1; /* Takes remaining space and allows truncation */
        min-width: 0; /* Important for ellipsis to work */
      }
      </style>
  </head>
  <body>
  <div class="grid">
  ${cards.join("\n")}
  </div>
  </body>
</html>`,
    { collapseWhitespace: true, minifyCSS: true }
  );
};

async function getOrderSlotCard2(
  slot: OrderSlot,
  orders: IOrder[],
  clients_info: { [key: string]: { brand: IClient["brand"]; tenant: IClient["tenant"], additionalPhone: IUser["additionalPhone"] } },
  variant?: string
) {
  if (!slot) return `<div class="card"></div>`;
  const foundOrder = orders.find(or => or._id === slot.order_id);
  if (!foundOrder) return `<div class="card">404</div>`;
  const foundItemClient = clients_info[foundOrder.client._id];

  const image = await (async () => {
    if (foundItemClient.tenant) return await getTenantLogo(foundItemClient.tenant._id);
    else return livoLogo;
  })();

  const itemData: { [item_id: string]: { product_name: string; qr: string } } = {};

  slot.items ??= [];

  let itemsDiv = "";
  let orderQrCode = "";

  if (variant === "container" && foundOrder.locked_items) {
    orderQrCode = await toDataURL(foundOrder._id, {
      margin: 0,
      width: 100,
    });
  }

  if (variant === "container") {
    itemsDiv = `<div class="flex flex-wrap flex-col">
    <div class="overfow-auto flex flex-1 flex-wrap gap-x-2 border border-solid border-gray-300 p-1">${escapeHtml(
      foundOrder.products.map(pr => pr.product.name).join(", ")
    )}</div>
    <div class="overfow-auto flex flex-1 flex-wrap gap-x-2 border border-solid border-gray-300 p-1">${escapeHtml(
      slot.items.map(it => it).join(", ")
    )}</div>
    </div>`;
  } else {
    for (const item_id of slot.items) {
      itemData[item_id] = {
        product_name: "",
        qr: await toDataURL(item_id, {
          margin: 0,
          width: 100,
        }),
      };
    }

    itemsDiv = `
      <div class="flex flex-wrap border border-solid border-gray-300 p-1">
      
    ${slot.items.map(
      (id, index) => `
        <div class="overfow-auto flex flex-1 gap-x-2 ">
          ${slot.items!.length === 1
              ? `<div style="width:100px;height:100px;background-image:url(${itemData[id].qr});flex:1;background-repeat: no-repeat;background-position-x: right;"></div>`
              : ""
          }
          <div class="flex flex-col justify-between" style="max-width: 45%;">
            <div>
              <div class="flex gap-x-1"><span class="font-weight-600 text-gray-600 flex-shrink-0">Produit : </span><span class="text-gray-600 ellipsis flex-shrink-1">${escapeHtml(foundOrder.products[0].product.name)}</span></div>
              <div class="flex gap-x-1"><span class="font-weight-600 text-gray-600 flex-shrink-0">Code : </span><span class="text-gray-600 ellipsis flex-shrink-1">${id}</span></div>
              ${!foundOrder.messages?.[0] ? "" : `<div class="flex gap-x-1"><span class="font-weight-600 text-gray-600 flex-shrink-0">Comment : </span><span class="text-gray-600 ellipsis flex-shrink-1">${foundOrder.messages[0].text}</span></div>`}
              ${index !== 0 ? "" : `<div class="flex gap-x-1"><span class="font-weight-600 text-gray-600 flex-shrink-0">Cost : </span><span class="text-gray-600 ellipsis flex-shrink-1">${foundOrder.cost} MAD</span></div>`}
              ${!foundOrder.replacing_order ? "" : `<div class="font-weight-600 text-yellow-500 underline">Change</div>`}
            </div>
          </div>
        </div>`
      )}
    </div>
    <div class="client-details-container">
      <div class="client-details-item">
        <span class="client-details-label">Marque : </span>
        <span class="client-details-value">${escapeHtml(foundOrder.client.brand.name)}</span>
      </div>
      ${!foundOrder.locked_items
        ? ""
        : `<div>
            <span class="client-details-label">Tél : </span>
            <span class="client-details-value">${foundItemClient.additionalPhone || foundOrder.client.user.phone}</span>
          </div>`}
    </div>`;
  }

  // border-2 border-dashed border-gray-300
  return `<div class="card text-sm relative flex flex-col is-seperator">
  <!--  -->
  <div class="flex ${variant === "container" && foundOrder.locked_items ? "justify-start" : "justify-between"} p-2">
    ${
      variant === "container" ? (
        ""
      ) : (
        `<img
          class="object-contain"
          width="60px"
          src="${image}"
        />`
      )
    }
    <div>
      <div style="${variant === "container" ? "" : "text-align: right;"}">
        ${variant === "container"
            ? `<img style="margin-bottom:5px;" class="object-contain" width="60px" src="${image}" />`
            : ""
        }
        <span class="!text-base font-medium text-gray-600">${foundOrder._id}</span>
        ${
          !foundOrder.replacing_order
            ? ""
            : `<span class="!text-sm font-medium text-gray-600 line-through">${foundOrder.replacing_order._id}</span>`
        }
      </div>
      ${variant === "container"
          ? ""
          : `<div style="text-align: right;"><span class="text-gray-600">${foundOrder.timestamps.created.toISOString() || ""}</span></div>`
      }
    </div>
    ${
      variant !== "container" ? (
        ""
      ) : (
        `<img
          class="object-contain"
          style="margin-right: 16px;margin-top: 10px;"
          width="60px"
          src="${orderQrCode}"
        />`
      )
    }
  </div>
  <!--  -->
  ${
    variant === "container" ? (
      `<div class="flex flex-col gap-y-2 p-2">
        <!--  -->
        <div class="flex items-center gap-x-1">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="h-6 w-6"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
            />
          </svg>
          <span class="font-medium text-gray-600">${escapeHtml(foundOrder.target.address)}, ${escapeHtml(foundOrder.target.city)} ${foundOrder.warehouse ? `(${escapeHtml(foundOrder.warehouse.name)})` : ""}</span>
        </div>
        <!--  -->
        <div class="flex items-center gap-x-1">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="h-6 w-6"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
            />
          </svg>

          <span class="font-medium text-gray-600">${escapeHtml(foundOrder.target.name)} (${escapeHtml(foundOrder.target.phone)})</span>
        </div>
        ${itemsDiv}
        <div class="flex items-center gap-x-1">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="h-6 w-6"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z"
            />
          </svg>
          <div class="font-medium text-gray-600">${foundOrder.cost} MAD</div>
        </div>
        <div class="flex flex-col gap-y-1">
          <span class="italic text-center">${escapeHtml(foundOrder.client.brand.name)}</span>
        </div>
      </div>`
    ) : (
      `<div class="flex flex-col p-2">
        <div class="flex justify-between">
          <div>
            <div class="flex gap-x-1">
              <span class="font-weight-600 text-gray-600">Destination:</span>
            </div><!--  -->
            <div class="flex items-center gap-x-1">
              <span class="text-gray-600">${escapeHtml(foundOrder.target.name)}</span>
            </div><!--  -->
            <div class="flex items-center gap-x-1">
              <span class="text-gray-600">${escapeHtml(foundOrder.target.phone)}</span>
            </div><!--  -->
            <div class="flex items-center gap-x-1">
              <span class="text-gray-600">${escapeHtml(foundOrder.target.address)}, ${escapeHtml(foundOrder.target.city)} ${foundOrder.warehouse ? `(${escapeHtml(foundOrder.warehouse.name)})` : ""}</span>
            </div>
          </div>
          <div class="grid-container">
            <div class="grid-item-title">PR</div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item-title">IJ</div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item-title">RP</div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item-title">AN</div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item-title">RF</div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
            <div class="grid-item"></div>
          </div>
        </div>
        ${itemsDiv}
      </div>`
    )
  }
  <!--  -->
  <!--  -->
  ${slot.items.length > 99 // hidden constantly
      ? `<div class="z-90 absolute bottom-0 left-0 right-1 h-[15px] bg-white/70 text-center text-xs text-gray-400">
  ...scannez commande en cas de debordement...
</div>`
      : ""
  }

</div>`;
}

function imgSrc(string?: string) {
  if (typeof string !== "string") return string;
  return "https://res.cloudinary.com/livo/image/upload/v1647186950/" + string + ".png";
}

async function getClientsBrands(items: IItem[]) {
  const client_brands: { [key: string]: IClient["brand"] } = {};
  for (const item of items) {
    const key = item.client._id;
    if (client_brands[key]) continue;
    const user = await User.findOne({ role: "client", "client._id": key, isMainUser: true, active: true }, "client.brand").lean();

    assert(!!user?.client?.brand);

    client_brands[key] = user.client.brand;
  }
  return client_brands;
}

async function getClientInfo(items: IItem[] | IOrder[], noLocked = false) {
  const client_info: { [key: string]: { brand: IClient["brand"]; tenant: IClient["tenant"]; additionalPhone: IUser["additionalPhone"] } } = {};
  for (const item of items) {
    const key = item.client._id;
    if (client_info[key]) continue;
    const user = await User.findOne(
      { role: "client", "client._id": key, isMainUser: true, active: true },
      "client.brand client.tenant client.lock_items additionalPhone"
    ).lean();

    assert(!!user?.client?.brand);

    if (user.client.lock_items && noLocked) throw new ClientError(`client ${user.client.brand.name} has 'lock_items' activated`);

    client_info[key] = { brand: user.client.brand, tenant: user.client.tenant, additionalPhone: user.additionalPhone };
  }
  return client_info;
}

const tenant_logo_map: { [key: string]: string } = {};

async function getTenantLogo(tenant_id: string) {
  if (!tenant_logo_map[tenant_id]) {
    const user = await User.findOne({ role: "tenant", "tenant._id": tenant_id }, "tenant role").lean();
    if (user?.role !== "tenant") return (tenant_logo_map[tenant_id] = livoLogo);
    tenant_logo_map[tenant_id] =
      imgSrc(user.tenant.styles.brandLogo) || `https://placehold.co/150x70?text=${user.tenant.domain}&font=roboto`;
  }

  return tenant_logo_map[tenant_id];
}

export const convertHtmlToPdf = async (html: string, gridType?: string) => {
  const options = (() => {
    if (gridType === "single") return { width: "8cm", height: "8cm" };
    if (gridType === "4x4") return { width: "16cm", height: "16cm" };
    return {};
  })();

  const { data, error } = await internalFetch(`http://${process.env.PRINT_SERVICE!}/convert/pdf`, {
    method: "POST",
    body: { html, options },
  });

  if (error) {
    console.log("ERROR: ", error);
    throw new ClientError(`print unavailable at the moment, try again  later.`);
  }

  return data;
};



export async function updateOrdersPrinters(order_ids: string[], user_id: string) {
  const { ok, n, nModified } = await Order.updateMany(
    { _id: { $in: order_ids }, "printers.user_id": { $ne: user_id } },
    {
      $push: { printers: { user_id } },
    },
    {}
  );
}
