"use client";

import { useState, useRef, useEffect } from "react";
import toast from "react-hot-toast";
import BeatLoader from "react-spinners/BeatLoader";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDownload,
  faChevronDown,
  faFilePdf,
  faFileImage,
} from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import axios from "@lib/axiosClient";
import styled from "styled-components";

interface Props {
  orderId: number | string;
  invoiceNo: string;
}

interface TokenItem {
  name: string;
  quantity: number;
  total: number;
}

interface TokenData {
  token: string;
  invoiceNo: string;
  paymentMethod?: string;
  isCod?: boolean;
  packedAt?: string | null;
  employee?: string;
  items: TokenItem[];
  orderTotal: number;
  credit?: {
    limit: number;
    used: number;
    available: number;
  } | null;
}

export const pickupTokenFor = (invoiceNo: string): string => {
  let hash = 2166136261;
  for (let i = 0; i < invoiceNo.length; i++) {
    hash ^= invoiceNo.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `T-${String((hash >>> 0) % 1000000).padStart(6, "0")}`;
};

interface ReceiptData {
  token: string;
  copyLabel: string;
  boxedToken: boolean;
  date: string;
  employee: string;
  invoiceNo: string;
  payment: string | null;
  items: { name: string; quantity: number; total: number }[];
  orderTotal: number;
  credit: { limit: number; used: number; available: number } | null;
  footer: string;
}

/**
 * Draws the token PNG to match invoices/pickup-token.blade.php (80mm receipt,
 * same sizes in mm/pt, same rows), so the PNG and the PDF look the same.
 */
const drawTokenPng = (d: ReceiptData): Promise<Blob> => {
  const MM = 4; // px per mm → 80mm = 320px
  const PT = 0.3528 * MM; // px per pt
  const SCALE = 3; // sharp on phones
  const W = 80 * MM;
  const PAD_X = 6 * MM;
  const FONT = '"DejaVu Sans Mono", Menlo, Consolas, monospace';
  const MUTED = "#555555";
  const money = (n: number) => `BDT ${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const limit = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}...` : s);

  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = 2000 * SCALE; // cropped to the content below
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Canvas context unavailable"));
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, 2000);
  ctx.textBaseline = "top";

  let y = 7 * MM;
  const font = (pt: number, bold = false) => {
    ctx.font = `${bold ? "bold " : ""}${pt * PT}px ${FONT}`;
    return pt * PT * 1.2; // line height
  };
  const center = (text: string, pt: number, bold = false, color = "#000000") => {
    const h = font(pt, bold);
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(text, W / 2, y);
    y += h;
  };
  const rule = () => {
    y += 2.5 * MM;
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 0.8 * PT;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(PAD_X, y);
    ctx.lineTo(W - PAD_X, y);
    ctx.stroke();
    ctx.setLineDash([]);
    y += 2.5 * MM;
  };
  const row = (left: string, right: string, opts: { bold?: boolean; rightBold?: boolean; color?: string } = {}) => {
    y += 0.9 * MM;
    const h = font(8.5, opts.bold);
    ctx.fillStyle = opts.color ?? "#000000";
    ctx.textAlign = "left";
    ctx.fillText(left, PAD_X, y);
    font(8.5, opts.bold || opts.rightBold);
    ctx.textAlign = "right";
    ctx.fillText(right, W - PAD_X, y);
    y += h + 0.9 * MM;
  };

  center("Tizaraa", 13, true);
  center("CORPORATE SHOP", 8, false, MUTED);
  rule();

  // "ORDER TOKEN · " muted, then the copy name in bold black, centred together
  const h = font(8);
  const lead = "ORDER TOKEN \u00B7 ";
  const leadW = ctx.measureText(lead).width;
  font(8, true);
  const copyW = ctx.measureText(d.copyLabel).width;
  const x0 = (W - leadW - copyW) / 2;
  ctx.textAlign = "left";
  font(8);
  ctx.fillStyle = MUTED;
  ctx.fillText(lead, x0, y);
  font(8, true);
  ctx.fillStyle = "#000000";
  ctx.fillText(d.copyLabel, x0 + leadW, y);
  y += h;

  y += 2 * MM;
  if (d.boxedToken) {
    const boxH = 24 * PT * 1.2 + 2 * MM;
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 1.2 * PT;
    ctx.strokeRect(PAD_X, y, W - PAD_X * 2, boxH);
    y += 1 * MM;
    center(d.token, 24, true);
    y += 1 * MM;
  } else {
    center(d.token, 24, true);
  }
  y += 1 * MM;
  rule();

  row("Date", d.date);
  row("Employee", limit(d.employee, 24));
  row("Order no.", `#${d.invoiceNo}`);
  if (d.payment) row("Payment", d.payment, { rightBold: true });
  rule();

  row("ITEM", "AMOUNT", { color: MUTED });
  d.items.forEach((item) => row(`${item.quantity}x ${limit(item.name, 20)}`, money(item.total)));
  rule();

  row("ORDER TOTAL", money(d.orderTotal), { bold: true });
  if (d.credit) {
    row("Credit limit", money(d.credit.limit));
    row("Used (incl. this)", money(d.credit.used));
    row("Available", money(d.credit.available), { bold: true });
  }
  rule();

  center(d.footer, 7.5, false, MUTED);
  y += 5 * MM;

  const out = document.createElement("canvas");
  out.width = W * SCALE;
  out.height = Math.ceil(y * SCALE);
  out.getContext("2d")?.drawImage(canvas, 0, 0);

  return new Promise((resolve, reject) => {
    out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas blob conversion failed"))), "image/png");
  });
};

/** "02 Dec 2026, 13:02" in Dhaka time, like the PDF; "-" when not packed. */
const dhakaDateTime = (iso?: string | null): string => {
  if (!iso) return "-";
  const date = new Date(iso.replace(/\.(\d{3})\d+/, ".$1")); // Safari rejects microseconds
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Dhaka",
  }).format(date);
};

const TokenDropdownWrapper = styled.div`
  position: relative;
  display: inline-block;
  z-index: 50;
`;

const MainButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 12px;
  font-size: 12px;
  font-weight: 600;
  color: #c2410c;
  background: #ffffff;
  border: 1px solid #c2410c;
  border-radius: 9999px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;

  &:hover {
    background: #fff7ed;
    border-color: #ea580c;
    color: #ea580c;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .arrow-icon {
    font-size: 10px;
    margin-left: 2px;
    transition: transform 0.2s ease;
  }

  &.open .arrow-icon {
    transform: rotate(180deg);
  }
`;

const MenuDropdown = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 99999;
  min-width: 220px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 12px 30px -5px rgba(0, 0, 0, 0.15), 0 8px 12px -6px rgba(0, 0, 0, 0.1);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  animation: fadeIn 0.15s ease-out;

  @media (max-width: 600px) {
    min-width: 200px;
    max-width: calc(100vw - 32px);
    right: 0;
    left: auto;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const MenuDivider = styled.div`
  height: 1px;
  background-color: #e2e8f0;
  margin: 4px 6px;
`;

const MenuSectionTitle = styled.div`
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #94a3b8;
  padding: 4px 10px 2px;
`;

const MenuItem = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 500;
  color: #334155;
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease, color 0.15s ease;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;

  &:hover, &:active {
    background: #f1f5f9;
    color: #0f172a;
  }

  &.wa-item:hover, &.wa-item:active {
    background: #f0fdf4;
    color: #16a34a;
  }

  @media (max-width: 600px) {
    padding: 10px 10px; /* larger tap target on mobile */
    font-size: 13px;
  }

  .item-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .item-icon {
    font-size: 14px;
    width: 16px;
    text-align: center;
  }

  .icon-pdf {
    color: #dc2626;
  }
  .icon-png {
    color: #2563eb;
  }
  .icon-wa {
    color: #22c55e;
  }

  .tag {
    font-size: 9px;
    font-weight: 600;
    padding: 2px 5px;
    border-radius: 4px;
    background: #f1f5f9;
    color: #64748b;
  }
`;

export default function CorporatePickupToken({ orderId, invoiceNo }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch token metadata from API
  const fetchTokenData = async (): Promise<TokenData | null> => {
    try {
      const response = await axios.get(`user/order/${orderId}/pickup-token?format=json`);
      if (response.data?.success && response.data?.data) {
        return response.data.data;
      }
      return null;
    } catch {
      return null;
    }
  };

  // Helper: Fetch PDF Blob
  const getPdfBlob = async (): Promise<Blob> => {
    const response = await axios.get(`user/order/${orderId}/pickup-token`, {
      responseType: "blob",
      headers: {
        Accept: "application/pdf",
      },
    });
    return response.data;
  };

  // PNG is drawn to match the PDF (see drawTokenPng)
  const generatePngBlob = async (): Promise<{ blob: Blob; token: string }> => {
    const tokenData = await fetchTokenData();
    const token = tokenData?.token || pickupTokenFor(invoiceNo);
    const method = tokenData?.paymentMethod;
    const blob = await drawTokenPng({
      token,
      copyLabel: "CORPORATE EMPLOYEE COPY",
      boxedToken: false,
      date: dhakaDateTime(tokenData?.packedAt),
      employee: tokenData?.employee || "Corporate Employee",
      invoiceNo,
      payment: tokenData?.isCod || method === "cod" ? "Cash on Delivery (COD)" : method === "sslcommerz" ? "Paid online" : null,
      items: tokenData?.items || [],
      orderTotal: tokenData?.orderTotal ?? 0,
      credit: tokenData?.credit ?? null,
      footer: "Show this token at the pickup counter.",
    });
    return { blob, token };
  };

  // 1. Download PDF
  const handleDownloadPdf = async () => {
    setLoading("pdf");
    try {
      const blob = await getPdfBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Tizaraa-Token-${pickupTokenFor(invoiceNo)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Token PDF downloaded successfully!");
      setOpen(false);
    } catch {
      toast.error("Could not download PDF. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  // 2. Download PNG
  const handleDownloadPng = async () => {
    setLoading("png");
    try {
      const { blob, token } = await generatePngBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Tizaraa-Token-${token}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Token PNG downloaded successfully!");
      setOpen(false);
    } catch {
      toast.error("Could not download PNG. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  // Helper to open WhatsApp Web/App with message
  const openWhatsAppUrl = (token: string, fileNotice = "") => {
    const text =
      `*Tizaraa Corporate Order Token*\n\n` +
      `📦 *Order No:* #${invoiceNo}\n` +
      `🔑 *Pickup Token:* *${token}*\n` +
      (fileNotice ? `📎 *${fileNotice}*\n` : "") +
      `\nShow this token at the pickup counter to collect your order.\n` +
      `https://tizaraa.shop`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "width=600,height=500");
  };

  // 3. Share on WhatsApp (PDF)
  const handleShareWhatsAppPdf = async () => {
    setLoading("wa-pdf");
    try {
      const token = pickupTokenFor(invoiceNo);
      const blob = await getPdfBlob();
      const fileName = `Tizaraa-Token-${token}.pdf`;
      const file = new File([blob], fileName, { type: "application/pdf" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Tizaraa Token ${token}`,
          text: `Pickup Token ${token} for Order #${invoiceNo}`,
        });
        toast.success("Shared PDF successfully!");
      } else {
        // Fallback: auto-download PDF and open WhatsApp with token details
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);

        openWhatsAppUrl(token, `Downloaded PDF: ${fileName} (attach in chat)`);
        toast.success("PDF saved! Opening WhatsApp to send...");
      }
      setOpen(false);
    } catch (e: any) {
      if (e?.name !== "AbortError") {
        toast.error("Could not share PDF to WhatsApp.");
      }
    } finally {
      setLoading(null);
    }
  };

  // 4. Share on WhatsApp (PNG)
  const handleShareWhatsAppPng = async () => {
    setLoading("wa-png");
    try {
      const { blob, token } = await generatePngBlob();
      const fileName = `Tizaraa-Token-${token}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Tizaraa Token ${token}`,
          text: `Pickup Token ${token} for Order #${invoiceNo}`,
        });
        toast.success("Shared PNG successfully!");
      } else {
        // Fallback: auto-download PNG and open WhatsApp with token details
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);

        openWhatsAppUrl(token, `Downloaded Image: ${fileName} (attach in chat)`);
        toast.success("PNG image saved! Opening WhatsApp to send...");
      }
      setOpen(false);
    } catch (e: any) {
      if (e?.name !== "AbortError") {
        toast.error("Could not share PNG to WhatsApp.");
      }
    } finally {
      setLoading(null);
    }
  };

  return (
    <TokenDropdownWrapper ref={wrapperRef}>
      <MainButton
        type="button"
        className={open ? "open" : ""}
        onClick={() => setOpen(!open)}
        disabled={!!loading}
      >
        {loading ? (
          <BeatLoader size={6} color="#c2410c" />
        ) : (
          <>
            <FontAwesomeIcon icon={faDownload} />
            <span>Download Token</span>
            <FontAwesomeIcon icon={faChevronDown} className="arrow-icon" />
          </>
        )}
      </MainButton>

      {open && (
        <MenuDropdown>
          {/* Download Options */}
          <MenuSectionTitle>Download File</MenuSectionTitle>
          <MenuItem type="button" onClick={handleDownloadPdf}>
            <div className="item-left">
              <FontAwesomeIcon icon={faFilePdf} className="item-icon icon-pdf" />
              <span>Download PDF</span>
            </div>
            <span className="tag">PDF</span>
          </MenuItem>

          <MenuItem type="button" onClick={handleDownloadPng}>
            <div className="item-left">
              <FontAwesomeIcon icon={faFileImage} className="item-icon icon-png" />
              <span>Download PNG</span>
            </div>
            <span className="tag">PNG</span>
          </MenuItem>

          <MenuDivider />

          {/* WhatsApp Share Options */}
          <MenuSectionTitle>Share on WhatsApp</MenuSectionTitle>
          <MenuItem type="button" className="wa-item" onClick={handleShareWhatsAppPdf}>
            <div className="item-left">
              <FontAwesomeIcon icon={faWhatsapp} className="item-icon icon-wa" />
              <span>Share PDF on WhatsApp</span>
            </div>
            <span className="tag">PDF</span>
          </MenuItem>

          <MenuItem type="button" className="wa-item" onClick={handleShareWhatsAppPng}>
            <div className="item-left">
              <FontAwesomeIcon icon={faWhatsapp} className="item-icon icon-wa" />
              <span>Share PNG on WhatsApp</span>
            </div>
            <span className="tag">PNG</span>
          </MenuItem>
        </MenuDropdown>
      )}
    </TokenDropdownWrapper>
  );
}
