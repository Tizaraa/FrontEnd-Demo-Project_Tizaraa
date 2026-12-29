"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import axios from "@lib/axiosClient";
import PaymentGatewayModal from "@component/PaymentGatewayModal";

const Wrap = styled.div`
 margin-top: 10px;

 button {
  width: 100%;
  min-height: 40px;
  padding: 8px 16px;
  border: 0;
  border-radius: 10px;
  background: ${({ theme }) => theme.tz.tone.danger.fill};
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
 }
 button:disabled {
  opacity: 0.6;
  cursor: wait;
 }
 button:focus-visible {
  outline: 2px solid ${({ theme }) => theme.tz.color.ink};
  outline-offset: 2px;
 }
 p {
  margin: 6px 0 0;
  font-size: 12px;
  color: ${({ theme }) => theme.tz.tone.danger.fg};
 }
`;

// Retry SSLCommerz for an unpaid corporate order while its pay window is open.
// The API allows paying any unpaid, not-cancelled order and makes a new transaction each time.
export default function PayAgainButton({ orderId }: { orderId: number | string }) {
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState("");
 const [gateway, setGateway] = useState<{ url: string; minutes: number } | null>(null);

 const pay = async (e: React.MouseEvent) => {
  e.preventDefault(); // the order list row is a link
  e.stopPropagation();
  setBusy(true);
  setError("");
  try {
   const res = await axios.post("pay-via-ajax", { order_id: Number(orderId), gateway: "sslcommerz" });
   if (!res.data?.redirect_url) throw new Error("no redirect");
   setGateway({ url: res.data.redirect_url, minutes: Number(res.data.pay_window_minutes) || 30 });
  } catch (err) {
   const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
   setError(msg || "Could not start the payment. Please try again.");
  } finally {
   setBusy(false);
  }
 };

 return (
  <Wrap>
   <button type="button" onClick={pay} disabled={busy}>
    {busy ? "Opening payment…" : "Pay again"}
   </button>
   {error && <p role="alert">{error}</p>}
   {gateway &&
    createPortal(
     // Portal out of the list row's <Link>; stop clicks bubbling back to it through React
     <div onClick={(e) => e.stopPropagation()}>
      <PaymentGatewayModal url={gateway.url} minutes={gateway.minutes} />
     </div>,
     document.body,
    )}
  </Wrap>
 );
}
