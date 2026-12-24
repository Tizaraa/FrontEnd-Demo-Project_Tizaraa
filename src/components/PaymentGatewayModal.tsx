"use client";

import { useEffect, useRef, useState } from "react";
import styled from "styled-components";

const Overlay = styled.div`
 position: fixed;
 inset: 0;
 z-index: 1600; /* same layer as Modal, above sticky header */
 background: rgba(0, 0, 0, 0.6);
 display: flex;
 align-items: center;
 justify-content: center;
 padding: 16px;

 .pg-box {
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 12px;
  padding: 28px 24px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
 }
 h3 {
  margin: 0 0 8px;
  font-size: 18px;
  color: #0f3460;
 }
 p {
  margin: 0 0 20px;
  font-size: 14px;
  line-height: 1.5;
  color: #4b5563;
 }
 .pg-spin {
  width: 36px;
  height: 36px;
  margin: 0 auto 16px;
  border: 3px solid #fde2d8;
  border-top-color: #f15024;
  border-radius: 50%;
  animation: pg-spin 0.9s linear infinite;
 }
 @keyframes pg-spin {
  to {
   transform: rotate(360deg);
  }
 }
 @media (prefers-reduced-motion: reduce) {
  .pg-spin {
   animation: none;
  }
 }
 button {
  display: block;
  width: 100%;
  padding: 11px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
 }
 .pg-primary {
  border: 0;
  background: #ec4462;
  color: #fff;
  margin-bottom: 10px;
 }
 .pg-secondary {
  border: 1px solid #dde5ee;
  background: #fff;
  color: #2c3a4a;
 }
`;

const WINDOW_NAME = "tizaraa-payment";

function openPaymentWindow(url: string): Window | null {
 const w = 520;
 const h = 760;
 const left = Math.max(0, window.screenX + (window.outerWidth - w) / 2);
 const top = Math.max(0, window.screenY + (window.outerHeight - h) / 2);
 return window.open(url, WINDOW_NAME, `width=${w},height=${h},left=${left},top=${top}`);
}

// SSLCommerz gateway in a separate window with the shop dimmed behind it.
// Not an iframe: bKash and some bank pages refuse to be framed ("refused to connect").
// The backend callback redirects to our own /orders page; once the window lands on
// our origin its URL becomes readable, and we move this tab there.
export default function PaymentGatewayModal({ url }: { url: string }) {
 const winRef = useRef<Window | null>(null);
 const [ready, setReady] = useState(false);

 useEffect(() => {
  // Guard against React StrictMode's double mount opening it twice
  if (!winRef.current || winRef.current.closed) winRef.current = openPaymentWindow(url);
  if (!winRef.current) {
   // Popup blocked: fall back to a normal redirect so payment still works
   window.location.href = url;
   return;
  }
  setReady(true);

  const timer = window.setInterval(() => {
   const w = winRef.current;
   if (!w) return;
   if (w.closed) {
    // Closed without finishing: unpaid order stays in the list and is auto-cancelled after 30 min
    window.clearInterval(timer);
    window.location.href = "/orders";
    return;
   }
   try {
    const href = w.location.href;
    if (href && href !== "about:blank") {
     window.clearInterval(timer);
     w.close();
     window.location.href = href;
    }
   } catch {
    // still on the SSLCommerz / bank domain (cross-origin): keep waiting
   }
  }, 500);

  return () => window.clearInterval(timer);
 }, [url]);

 const reopen = () => {
  const w = winRef.current;
  if (w && !w.closed) w.focus();
  else winRef.current = openPaymentWindow(url);
 };

 const cancel = () => {
  winRef.current?.close();
  window.location.href = "/orders";
 };

 if (!ready) return null;

 return (
  <Overlay role="dialog" aria-modal="true" aria-labelledby="pg-title">
   <div className="pg-box">
    <div className="pg-spin" aria-hidden="true" />
    <h3 id="pg-title">Complete your payment</h3>
    <p>
     A secure SSLCommerz window is open. Finish the payment there (card, bKash, Nagad or bank) and this page
     will update by itself.
    </p>
    <button type="button" className="pg-primary" onClick={reopen}>
     Show payment window
    </button>
    <button type="button" className="pg-secondary" onClick={cancel}>
     Cancel payment
    </button>
   </div>
  </Overlay>
 );
}
