import styled from "styled-components";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import SEO from "../SEO/SEO";
import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { trackPurchase } from "../../utilis/analytics";
import { setCartItems } from "../../features/cartSlice";

const OrderSuccess = () => {
  const dispatch = useDispatch();
  const trackingStarted = useRef(false);
  const location = useLocation();

  const cartItems = useSelector(
    (state) => state.cart.cartItems
  );

  const selectedCurrency = useSelector(
    (state) => state.currency.selectedCurrency
  );

  const { t } = useTranslation();

  const orderTotal =
    cartItems?.reduce(
      (total, item) =>
        total + Number(item.price) * Number(item.quantity),
      0
    ) || 0;

  useEffect(() => {
    if (trackingStarted.current) return;

    const params = new URLSearchParams(location.search);

    const paymentIntent = params.get("payment_intent");
    const redirectStatus = params.get("redirect_status");

    // Only track successful Stripe redirects.
    if (
      redirectStatus !== "succeeded" ||
      !paymentIntent ||
      !cartItems?.length
    ) {
      return;
    }

    const storageKey = `enouza_purchase_${paymentIntent}`;

    try {
      // Prevent duplicate Purchase events for the same payment.
      if (localStorage.getItem(storageKey)) {
        trackingStarted.current = true;
        dispatch(setCartItems([]));
        return;
      }

      trackingStarted.current = true;

      const items = cartItems.map((item) => ({
        productId: item.id,
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity),
      }));

      trackPurchase({
        transactionId: paymentIntent,
        items,
        currency: selectedCurrency || "EUR",
        value: orderTotal,
      });

      // Save the transaction ID to prevent repeat tracking.
      localStorage.setItem(storageKey, "true");

      // Clear Redux cart and persisted localStorage cart.
      dispatch(setCartItems([]));

    } catch (error) {
      trackingStarted.current = false;
      console.error("Purchase tracking failed:", error);
    }
  }, [
    location.search,
    cartItems,
    selectedCurrency,
    orderTotal,
    dispatch,
  ]);

  return (
    <SuccessContainer>
      <SEO title="Order Confirmation" />

      <Message>
        {t("orderSuccess.orderPlacedSuccessfully")}
      </Message>

      <SubText>
        {t("orderSuccess.orderProcessingMessage")}
      </SubText>

      <Button to="/">
        {t("orderSuccess.backToHome")}
      </Button>
    </SuccessContainer>
  );
};

export default OrderSuccess;

const SuccessContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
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