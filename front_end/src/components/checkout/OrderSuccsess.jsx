
import styled from "styled-components";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { loadStripe } from "@stripe/stripe-js";

import SEO from "../SEO/SEO";
import { trackPurchase } from "../../utilis/analytics";

// Use the same publishable key as your checkout.
const stripePromise = loadStripe(
  import.meta.env.VITE_STRIPE_PUBLIC_KEY
);

const OrderSuccess = () => {
  const { t } = useTranslation();

  const cartItems = useSelector(
    (state) => state.cart.cartItems
  );

  const selectedCurrency = useSelector(
    (state) => state.currency.selectedCurrency
  );

  const [paymentStatus, setPaymentStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");

  const trackingStarted = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const verifyAndTrackPurchase = async () => {
      if (trackingStarted.current) return;

      const params = new URLSearchParams(window.location.search);

      const paymentIntentId = params.get("payment_intent");
      const clientSecret = params.get(
        "payment_intent_client_secret"
      );

      if (!paymentIntentId || !clientSecret) {
        if (isMounted) {
          setPaymentStatus("error");
          setErrorMessage("Payment information is missing.");
        }
        return;
      }

      // Remove Stripe's client secret from the visible URL.
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );

      try {
        const stripe = await stripePromise;

        if (!stripe) {
          throw new Error("Stripe could not be initialized.");
        }

        const { paymentIntent, error } =
          await stripe.retrievePaymentIntent(clientSecret);

        if (error) {
          throw new Error(error.message);
        }

        if (!paymentIntent ||
            paymentIntent.id !== paymentIntentId) {
          throw new Error("Payment verification failed.");
        }

        if (paymentIntent.status !== "succeeded") {
          if (isMounted) {
            setPaymentStatus(paymentIntent.status);
          }
          return;
        }

        if (isMounted) {
          setPaymentStatus("success");
        }

        // Prevent duplicate tracking on refresh or React remount.
        const storageKey = `enouza_purchase_${paymentIntent.id}`;

        if (localStorage.getItem(storageKey)) {
          return;
        }

        if (trackingStarted.current) return;
        trackingStarted.current = true;

        const currency = (
          paymentIntent.currency || selectedCurrency || "usd"
        ).toUpperCase();

        // Convert Stripe's smallest currency unit into major units.
        const fractionDigits = new Intl.NumberFormat("en", {
          style: "currency",
          currency,
        }).resolvedOptions().maximumFractionDigits;

        const purchaseValue =
          Number(paymentIntent.amount_received) /
          Math.pow(10, fractionDigits);

        const items = (cartItems || []).map((item) => ({
          productId: String(
            item.selectedSku?.sku_attr ||
            item.id
          ),

          name:
            typeof item.name === "string"
              ? item.name
              : item.name?.en || "Product",

          price: Number(item.price),
          quantity: Number(item.quantity),
        }));

        if (!items.length) {
          console.warn(
            "Purchase verified, but cart items are unavailable for tracking."
          );
          return;
        }

        trackPurchase({
          transactionId: paymentIntent.id,
          items,
          currency,
          value: purchaseValue,
        });

        localStorage.setItem(
          storageKey,
          "tracked"
        );

      } catch (error) {
        console.error(
          "Purchase verification failed:",
          error
        );

        if (isMounted) {
          setPaymentStatus("error");
          setErrorMessage(error.message);
        }
      }
    };

    verifyAndTrackPurchase();

    return () => {
      isMounted = false;
    };
  }, [cartItems, selectedCurrency]);

  return (
    <SuccessContainer>
      <SEO title="Order Confirmation" />

      {paymentStatus === "loading" && (
        <>
          <Message>Verifying your payment...</Message>
          <SubText>
            Please wait while we confirm your order.
          </SubText>
        </>
      )}

      {paymentStatus === "success" && (
        <>
          <Message>
            {t("orderSuccess.orderPlacedSuccessfully")}
          </Message>

          <SubText>
            {t("orderSuccess.orderProcessingMessage")}
          </SubText>

          <Button to="/">
            {t("orderSuccess.backToHome")}
          </Button>
        </>
      )}

      {paymentStatus === "error" && (
        <>
          <Message>Payment verification required</Message>
          <SubText>
            {errorMessage ||
              "We could not verify your payment. Please contact us."}
          </SubText>
        </>
      )}

      {paymentStatus !== "loading" &&
        paymentStatus !== "success" &&
        paymentStatus !== "error" && (
          <>
            <Message>Payment is processing</Message>
            <SubText>
              Your payment has not been confirmed yet.
              Please check again shortly.
            </SubText>
          </>
        )}
    </SuccessContainer>
  );
};

export default OrderSuccess;

const SuccessContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px;
  background: #f9f9f9;
  text-align: center;
`;

const Message = styled.h1`
  font-size: 2rem;
  color: #28a745;
`;

const SubText = styled.p`
  font-size: 1.2rem;
  margin: 10px 0;
`;

const Button = styled(Link)`
  text-decoration: none;
  background: #007bff;
  color: #fff;
  padding: 12px 20px;
  font-size: 1rem;
  border-radius: 5px;
  margin-top: 20px;

  &:hover {
    background: #0056b3;
  }
`;
