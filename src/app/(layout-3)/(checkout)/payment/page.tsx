// GLOBAL CUSTOM COMPONENTS
"use client";
import Grid from "@component/grid/Grid";
// PAGE SECTION COMPONENTS
import PaymentForm from "@sections/payment/PaymentForm";
import PaymentSummary from "@sections/payment/PaymentSummary";
import { useState, useEffect } from "react";
import authService from "services/authService";
import { useRouter } from "next/navigation";

// import tizaraa_watermark from "../../../../../public/assets/images/tizaraa_watermark/TizaraaSeal.png.png"
import Watermark from "@component/watermark/Watermark";
import StickySummary from "@sections/checkout/StickySummary";
import Image from "next/image";
import NextImage from "@component/NextImage";
import CorporatePaymentForm, { CorporateCoupon } from "@sections/payment/CorporatePaymentForm";

export default function Checkout() {
 const [isLoggedIn, setIsLoggedIn] = useState(false);
 const [seller_type, setSellerType] = useState("");
 const [corporateMethod, setCorporateMethod] = useState("");
 const [coupon, setCoupon] = useState<CorporateCoupon | null>(null);
 const router = useRouter();

 useEffect(() => {
  // Check if the user is authenticated
  const authenticated = authService.isAuthenticated();
  setIsLoggedIn(authenticated);

  // If not authenticated, redirect to the login page
  if (!authenticated) {
   router.push("/login");
  }
 }, [router]);

 useEffect(() => {
  if (typeof window !== "undefined") {
   setTimeout(() => {
    const seller_type = localStorage.getItem("seller_type") || "";
    setSellerType(seller_type.toLowerCase());
   }, 100);
  }
 }, []);

 // If the user is not logged in, prevent rendering the components
 if (!isLoggedIn) {
  return null; // You can also return a loader or a placeholder here
 }

 return (
  <>
   {/* Background image */}
   <Watermark offsetY="-25%" />

   <main
    style={{
     position: "relative",
     background: "none",
    }}
   >
    <Grid container flexWrap="wrap-reverse" spacing={6}>
     <Grid item lg={8} md={8} xs={12}>
      {seller_type.toLocaleLowerCase() === "corporate" ? (
       <CorporatePaymentForm onMethodChange={setCorporateMethod} coupon={coupon} onCouponChange={setCoupon} />
      ) : (
       <PaymentForm />
      )}
     </Grid>

     <Grid item lg={4} md={4} xs={12}>
      <StickySummary>
       <PaymentSummary seller_type={seller_type} isCod={corporateMethod === "cod"} coupon={coupon} />
      </StickySummary>
     </Grid>
    </Grid>
   </main>
  </>
 );
}
