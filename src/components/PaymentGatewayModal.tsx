"use client";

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
  position: relative;
  width: 100%;
  max-width: 480px;
  height: min(720px, 100%);
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
 }
 .pg-close {
  position: absolute;
  top: 6px;
  right: 8px;
  z-index: 1;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
 }
 iframe {
  width: 100%;
  height: 100%;
  border: 0;
 }
`;

// SSLCommerz gateway shown over the page instead of leaving the site.
// The backend callback redirects to our own /orders page; once the iframe lands
// on our origin its URL becomes readable, and we move the whole tab there.
export default function PaymentGatewayModal({ url }: { url: string }) {
 const handleLoad = (e: React.SyntheticEvent<HTMLIFrameElement>) => {
  try {
   const href = e.currentTarget.contentWindow?.location.href;
   if (href && href !== "about:blank") window.location.href = href;
  } catch {
   // still on the SSLCommerz domain (cross-origin): keep showing it
  }
 };

 return (
  <Overlay role="dialog" aria-modal="true" aria-label="Online payment">
   <div className="pg-box">
    <button
     type="button"
     className="pg-close"
     aria-label="Close payment"
     // Unpaid order stays in the list and is auto-cancelled after 30 min
     onClick={() => (window.location.href = "/orders")}
    >
     ×
    </button>
    <iframe src={url} title="SSLCommerz payment" allow="payment" onLoad={handleLoad} />
   </div>
  </Overlay>
 );
}
