"use client";

import { useEffect, useRef, useState } from "react";
import styled from "styled-components";

const Overlay = styled.div`
 position: fixed;
 inset: 0;
 z-index: 1600; /* same layer as Modal, above sticky header */
 background: rgba(11, 31, 51, 0.62);
 backdrop-filter: blur(3px);
 display: flex;
 align-items: center;
 justify-content: center;
 padding: 16px;
 animation: pg-fade 0.2s ease-out both;

 .pg-box {
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.35);
  animation: pg-rise 0.3s cubic-bezier(0.2, 0.7, 0.2, 1) both;
 }
 .pg-head {
  background: linear-gradient(135deg, #0f3460, #16213e);
  color: #fff;
  padding: 22px 24px 20px;
  text-align: center;
 }
 .pg-lock {
  width: 52px;
  height: 52px;
  margin: 0 auto 12px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
 }
 .pg-lock::after {
  content: "";
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 2px solid transparent;
  border-top-color: #ff7a45;
  animation: pg-spin 1s linear infinite;
 }
 h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
 }
 .pg-sub {
  margin: 6px 0 0;
  font-size: 13px;
  color: #c9d6e4;
 }
 .pg-body {
  padding: 20px 24px 24px;
 }
 ol {
  list-style: none;
  margin: 0 0 18px;
  padding: 0;
 }
 li {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 13.5px;
  line-height: 1.45;
  color: #2c3a4a;
  margin-bottom: 10px;
 }
 .pg-num {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #fff1ec;
  color: #f15024;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
 }
 .pg-methods {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 18px;
  font-size: 11px;
  color: #7a8a99;
 }
 .pg-methods img {
  height: 22px;
  width: auto;
  border-radius: 4px;
  border: 1px solid #e3eaf2;
  background: #fff;
  padding: 2px 4px;
 }
 .pg-chip {
  border: 1px solid #e3eaf2;
  border-radius: 4px;
  padding: 4px 7px;
  font-weight: 600;
  color: #4a5b6e;
 }
 button {
  display: block;
  width: 100%;
  padding: 12px 16px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
 }
 button:focus-visible {
  outline: 2px solid #f15024;
  outline-offset: 2px;
 }
 .pg-primary {
  border: 0;
  background: #ec4462;
  color: #fff;
  margin-bottom: 10px;
 }
 .pg-primary:hover {
  background: #d63a56;
 }
 .pg-secondary {
  border: 1px solid #dde5ee;
  background: #fff;
  color: #2c3a4a;
 }
 .pg-secondary:hover {
  background: #f5f9fc;
 }
 .pg-note {
  margin: 0 0 18px;
  padding: 10px 12px;
  border: 1px solid #fde68a;
  border-radius: 10px;
  background: #fff8e6;
  font-size: 12.5px;
  line-height: 1.45;
  color: #92400e;
  text-align: center;
 }
 .pg-note strong {
  display: block;
  margin-bottom: 2px;
  font-size: 13px;
 }

 @keyframes pg-spin {
  to {
   transform: rotate(360deg);
  }
 }
 @keyframes pg-fade {
  from {
   opacity: 0;
  }
 }
 @keyframes pg-rise {
  from {
   opacity: 0;
   transform: translateY(12px) scale(0.98);
  }
 }
 @media (prefers-reduced-motion: reduce) {
  &,
  .pg-box,
  .pg-lock::after {
   animation: none;
  }
 }
`;

const WINDOW_NAME = "tizaraa-payment";

// Centre the window over the browser, but keep it fully inside the screen
// (it was opening half off the right edge on smaller / multi-monitor setups).
function openPaymentWindow(url: string): Window | null {
 const scr = window.screen as Screen & { availLeft?: number; availTop?: number };
 const availLeft = scr.availLeft ?? 0;
 const availTop = scr.availTop ?? 0;
 const w = Math.min(500, scr.availWidth - 20);
 const h = Math.min(720, scr.availHeight - 60);
 const centreLeft = (window.screenX ?? window.screenLeft) + (window.outerWidth - w) / 2;
 const centreTop = (window.screenY ?? window.screenTop) + (window.outerHeight - h) / 2;
 const left = Math.round(Math.min(Math.max(centreLeft, availLeft), availLeft + scr.availWidth - w));
 const top = Math.round(Math.min(Math.max(centreTop, availTop), availTop + scr.availHeight - h));
 return window.open(url, WINDOW_NAME, `popup=yes,width=${w},height=${h},left=${left},top=${top}`);
}

// SSLCommerz gateway in a separate window with the shop dimmed behind it.
// Not an iframe: bKash and some bank pages refuse to be framed ("refused to connect").
// The backend callback redirects to our own /orders page; once the window lands on
// our origin its URL becomes readable, and we move this tab there.
export default function PaymentGatewayModal({ url, minutes = 30 }: { url: string; minutes?: number }) {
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
  <Overlay role="dialog" aria-modal="true" aria-labelledby="pg-title" aria-describedby="pg-desc">
   <div className="pg-box">
    <div className="pg-head">
     <div className="pg-lock" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
       <rect x="4" y="11" width="16" height="10" rx="2" />
       <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
     </div>
     <h3 id="pg-title">Complete your payment</h3>
     <p className="pg-sub">Secure checkout by SSLCommerz</p>
    </div>

    <div className="pg-body">
     <ol id="pg-desc">
      <li>
       <span className="pg-num">1</span>
       <span>A secure payment window has opened. Choose card, bKash, Nagad or bank there.</span>
      </li>
      <li>
       <span className="pg-num">2</span>
       <span>Finish the payment. This page will update by itself, so please keep it open.</span>
      </li>
     </ol>

     <div className="pg-methods" aria-label="Accepted payment methods">
      <img src="/assets/images/payment/Bkash.png" alt="bKash" />
      <img src="/assets/images/payment/Nagad.avif" alt="Nagad" />
      <span className="pg-chip">VISA</span>
      <span className="pg-chip">Mastercard</span>
     </div>

     <p className="pg-note" role="note">
      <strong>Please pay within {minutes} minutes.</strong> If the payment is not completed in {minutes} minutes, your order
      will be cancelled automatically.
     </p>
     <button type="button" className="pg-primary" onClick={reopen}>
      Can’t see it? Show payment window
     </button>
     <button type="button" className="pg-secondary" onClick={cancel}>
      Cancel payment
     </button>
    </div>
   </div>
  </Overlay>
 );
}
