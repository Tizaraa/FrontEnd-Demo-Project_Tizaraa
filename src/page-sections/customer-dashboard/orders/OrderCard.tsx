"use client";

import Link from "next/link";
import { format } from "date-fns";
import styled, { keyframes } from "styled-components";
import { currency } from "@utils/utils";
import PayAgainButton from "@component/PayAgainButton";
import { ToneChip, Tone } from "../ui";
import { buildStatusBuckets, normalizeStatus, rowDisplayTotal, statusLabel } from "./orderRowStatus";

// One order on a dashboard order list. All five lists (all, pending, delivered,
// cancelled, return) render this card; they differ only in where it links.

// Shared by the card and the column header so both line up
// One aligned row per order (Baymard: people come to the order list to track,
// return, review, cancel or get an invoice, so status + next action sit on the
// card itself). Columns: order (id + date) · items · payment · total · status ·
// action. A coloured stripe and icon tile show the status at a glance.
// Motion: fade-up once (staggered) and hover lift; nothing loops.
const columns =
 "minmax(0, 1.4fr) minmax(0, 0.6fr) minmax(0, 1.1fr) minmax(0, 0.9fr) minmax(0, 1.3fr) 96px"; // fixed action column so header and cards line up

const cardIn = keyframes`
 from { opacity: 0; transform: translateY(10px); }
 to { opacity: 1; transform: none; }
`;

// Paid / Unpaid badge for corporate online (SSLCommerz) orders
const payPop = keyframes`
 0% { opacity: 0; transform: scale(0.6); }
 60% { opacity: 1; transform: scale(1.12); }
 100% { opacity: 1; transform: scale(1); }
`;
const checkDraw = keyframes`
 from { stroke-dashoffset: 14; }
 to { stroke-dashoffset: 0; }
`;
const waitRing = keyframes`
 0% { box-shadow: 0 0 0 0 currentColor; }
 70%, 100% { box-shadow: 0 0 0 6px transparent; }
`;

const PayBadge = styled(ToneChip)`
 margin-top: 4px;
 padding: 2px 8px;
 font-size: 11px;
 animation: ${payPop} 420ms cubic-bezier(0.2, 0.9, 0.3, 1.3) both;

 svg {
  width: 12px;
  height: 12px;
 }
 svg path {
  stroke-dasharray: 14;
  animation: ${checkDraw} 420ms 220ms ease-out both;
 }
 .pb-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  animation: ${waitRing} 1.6s ease-out infinite;
 }

 @media (max-width: 640px) {
  margin: 0 0 0 6px;
 }

 ${({ theme }) => theme.tz.media.reducedMotion} {
  animation: none;
  svg path,
  .pb-dot {
   animation: none;
  }
 }
`;

type PayState = { label: string; tone: Tone; mark: "check" | "wait" | "none" };

/** Paid or not, for a corporate order paid online; null for every other order. */
function payState(order: any): PayState | null {
 if (!order.is_corporate || (order.payment_method ?? "").toLowerCase() !== "sslcommerz") return null;
 const ps = (order.payment_status ?? "").toLowerCase();
 if (ps === "refunded") return { label: "Refunded", tone: "neutral", mark: "check" };
 if (ps === "paid" || ps === "partially_refunded") return { label: "Paid", tone: "success", mark: "check" };
 // Auto-cancelled before the money arrived: nothing is owed any more
 if (normalizeStatus(order.status) === "cancelled") return { label: "Not paid", tone: "neutral", mark: "none" };
 return { label: "Unpaid", tone: "warning", mark: "wait" };
}

const stagger = Array.from({ length: 12 }, (_, i) => `&:nth-child(${i + 1}) { animation-delay: ${i * 40}ms; }`).join("\n");

const Card = styled(Link)<{ $tone: Tone }>`
 position: relative;
 display: grid;
 grid-template-columns: ${columns};
 align-items: center;
 gap: 14px;
 margin-bottom: 12px;
 padding: 14px 18px 14px 22px;
 overflow: hidden;
 background: ${({ theme }) => theme.tz.color.paper};
 border: 1px solid ${({ theme }) => theme.tz.color.line};
 border-radius: 16px;
 color: inherit;
 text-decoration: none;
 transition: box-shadow 200ms, border-color 150ms, transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
 animation: ${cardIn} 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
 ${stagger}

 /* Status stripe */
 &::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 4px;
  background: ${({ theme, $tone }) => theme.tz.tone[$tone].fill};
 }

 &:hover {
  border-color: ${({ theme }) => theme.tz.color.slate};
  box-shadow: 0 10px 26px rgba(14, 52, 96, 0.1);
  transform: translateY(-2px);

  .oc-action svg {
   transform: translateX(3px);
  }
 }

 &:focus-visible {
  outline: none;
  box-shadow: ${({ theme }) => theme.tz.focusRing};
 }

 .oc-order {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-width: 0;
 }

 .oc-icon {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  color: ${({ theme, $tone }) => theme.tz.tone[$tone].fg};
  background: ${({ theme, $tone }) => theme.tz.tone[$tone].bg};
 }

 .oc-id {
  min-width: 0;
 }

 .oc-invoice {
  display: block;
  overflow: hidden;
  font-weight: 700;
  color: ${({ theme }) => theme.tz.color.ink};
  white-space: nowrap;
  text-overflow: ellipsis;
 }

 .oc-date {
  font-size: 13px;
  color: ${({ theme }) => theme.tz.color.slate};
 }

 .oc-cell {
  font-size: 14px;
  color: ${({ theme }) => theme.tz.color.inkSoft};
 }

 .oc-items {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  justify-self: center;
  font-weight: 600;
 }

 .oc-pay {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  justify-self: center;
  font-weight: 500;
 }

 .oc-total {
  font-family: ${({ theme }) => theme.tz.font.display};
  font-size: 16px;
  font-weight: 700;
  color: ${({ theme }) => theme.tz.color.ink};
  font-variant-numeric: tabular-nums;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  justify-self: center;
 }

 .oc-status {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  justify-content: center;
  justify-self: center;
 }

 .oc-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 6px;
  border-radius: 50%;
  vertical-align: middle;
  background: currentColor;
 }

 .oc-action {
  justify-self: center;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1.5px solid ${({ theme }) => theme.tz.color.line};
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  color: ${({ theme }) => theme.tz.color.inkSoft};
  white-space: nowrap;
  transition: border-color 150ms, color 150ms, background-color 150ms;

  svg {
   transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
  }
 }
 .oc-action.track {
  border-color: ${({ theme }) => theme.tz.color.ember};
  color: ${({ theme }) => theme.tz.color.emberDeep};
 }
 &:hover .oc-action {
  border-color: ${({ theme }) => theme.tz.color.ember};
  color: ${({ theme }) => theme.tz.color.emberDeep};
  background: ${({ theme }) => theme.tz.color.emberTint};
 }

 .oc-label {
  display: none;
 }

 /* Phones: order + total on top, then items/payment, then status + action */
 @media (max-width: 768px) {
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px 12px;
  padding: 14px 14px 14px 18px;

  .oc-order {
   grid-column: 1;
   justify-content: flex-start;
  }
  .oc-total {
   grid-column: 2;
   grid-row: 1;
   text-align: right;
   justify-self: end;
   display: block;
  }
  .oc-items,
  .oc-pay {
   display: inline;
  }
  .oc-items {
   grid-column: 1;
   text-align: left;
   justify-self: start;
  }
  .oc-pay {
   grid-column: 2;
   text-align: right;
   justify-self: end;
  }
  .oc-status {
   grid-column: 1;
   justify-content: flex-start;
   justify-self: start;
  }
  .oc-action {
   grid-column: 2;
   justify-self: end;
  }
  .oc-label {
   display: inline;
  }
 }

 ${({ theme }) => theme.tz.media.reducedMotion} {
  transition: none;
  animation: none;

  &:hover {
   transform: none;
  }
 }
`;

const Head = styled.div`
 display: grid;
 grid-template-columns: ${columns};
 align-items: center;
 gap: 14px;
 padding: 0 18px 8px 22px;
 font-size: 12px;
 font-weight: 700;
 letter-spacing: 0.04em;
 text-transform: uppercase;
 color: ${({ theme }) => theme.tz.color.slate};

 .head-center {
  text-align: center;
 }

 @media (max-width: 768px) {
  display: none;
 }
`;

// Line icon per status
const STATUS_ICON: Record<string, string> = {
 pending: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z",
 confirmed: "M5 12l4 4 10-10",
 processing: "M4 7h16M4 12h16M4 17h10",
 ready_for_pickup: "M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2",
 shipped: "M3 6h11v9H3zM14 9h4l3 3v3h-7M7 18.5a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6zM17 18.5a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6z",
 delivered: "M4 12l5 5L20 6",
 cancelled: "M6 6l12 12M18 6L6 18",
 return_requested: "M4 9h11a5 5 0 010 10H9M8 5L4 9l4 4",
 returned: "M4 9h11a5 5 0 010 10H9M8 5L4 9l4 4",
 refunded: "M3 7h18v10H3zM12 15a3 3 0 100-6 3 3 0 000 6z",
};

const PAYMENT_LABEL: Record<string, string> = {
 cod: "Cash on delivery",
 cash_on_delivery: "Cash on delivery",
 corporate_credit: "Company credit",
 bkash: "bKash",
 nagad: "Nagad",
 card: "Card",
 sslcommerz: "Online payment",
 online: "Online payment",
};
const paymentLabel = (m?: string) =>
 !m ? "—" : PAYMENT_LABEL[m.toLowerCase()] ?? m.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());

// In progress → "Track"; finished → "View"
const IN_PROGRESS = new Set(["pending", "confirmed", "processing", "ready_for_pickup", "shipped", "return_requested"]);

const Ico = ({ d }: { d: string }) => (
 <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d={d} />
 </svg>
);

export function statusTone(status: string): Tone {
 switch (normalizeStatus(status)) {
  case "pending":
  case "return_requested":
   return "warning";
  case "delivered":
   return "success";
  case "cancelled":
   return "danger";
  case "returned":
  case "refunded":
   return "neutral";
  default:
   return "info";
 }
}

export function OrderListHead() {
 return (
  <Head aria-hidden="true">
   <span className="head-center">Order</span>
   <span className="head-center">Items</span>
   <span className="head-center">Payment</span>
   <span className="head-center">Total</span>
   <span className="head-center">Status</span>
   <span className="head-center">Action</span>
  </Head>
 );
}

export default function OrderCard({ order, href }: { order: any; href: string }) {
 const buckets = buildStatusBuckets(order);
 const key = normalizeStatus(order.status);
 const activeTone = statusTone(order.status);
 const tracking = IN_PROGRESS.has(key);
 const pay = payState(order);

 return (
  <Card href={href} $tone={activeTone}>
   <span className="oc-order">
    <span className="oc-icon">
     <Ico d={STATUS_ICON[key] ?? STATUS_ICON.processing} />
    </span>
    <span className="oc-id">
     <span className="oc-invoice">{order.invoice}</span>
     <span className="oc-date">{format(new Date(order.date), "MMM dd, yyyy")}</span>
    </span>
   </span>
   <span className="oc-cell oc-items">
    {order.item_count}
    <span className="oc-label"> {order.item_count === 1 ? "item" : "items"}</span>
   </span>
   <span className="oc-cell oc-pay">
    {paymentLabel(order.payment_method)}
    {pay && (
     <PayBadge $tone={pay.tone}>
      {pay.mark === "check" && (
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 6 9 17l-5-5" />
       </svg>
      )}
      {pay.mark === "wait" && <span className="pb-dot" aria-hidden="true" />}
      {pay.label}
     </PayBadge>
    )}
    {pay?.label === "Unpaid" && order.pay_deadline && Date.parse(order.pay_deadline) > Date.now() && (
     <PayAgainButton orderId={order.id} />
    )}
   </span>
   <span className="oc-total">{currency(rowDisplayTotal(order))}</span>
   <span className="oc-status">
    {(buckets.length > 0 ? buckets : [{ label: statusLabel(order), count: order.item_count }]).map((bucket) => (
     <ToneChip
      key={bucket.label}
      $tone={bucket.label === "Cancel" ? "danger" : bucket.label === "Returned" ? "neutral" : activeTone}
     >
      <span className="oc-dot" aria-hidden="true" />
      {bucket.count} {bucket.label}
     </ToneChip>
    ))}
   </span>
   <span className={`oc-action${tracking ? " track" : ""}`}>
    {tracking ? "Track" : "View"}
    <Ico d="M5 12h14M13 6l6 6-6 6" />
   </span>
  </Card>
 );
}
