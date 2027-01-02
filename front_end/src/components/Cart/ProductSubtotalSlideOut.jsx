import React from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

import CurrencyPrice from "../../../common/CurrencyPrice";
import { getCartTotals } from "../../utilis/cartUtils";

function ProductSubtotalSlideOut(props) {
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  const savedCountry =
    window.localStorage.getItem("country");

  const cartItems = props.cartItems || [];

  /* ================= CART TOTALS ================= */

  const {
    subtotal,
    bundleSavings,
  } = getCartTotals(cartItems);

  const originalSubtotal =
    Math.round((subtotal + bundleSavings) * 100) / 100;

  const hasBundleDiscount = bundleSavings > 0;

  /* ================= CHECKOUT ================= */

  const navigateToCheckout = () => {
    if (!cartItems.length) return;

    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", "begin_checkout", {
          currency: "USD",

          value: subtotal,

          items: cartItems.map((item) => ({
            item_id: String(
              item?.selectedSku?.sku_attr ||
              item?.id
            ),

            item_name:
              item?.name?.[i18n.language] ||
              item?.name?.en ||
              "Product",

            price: Number(item?.price || 0),

            quantity: Number(item?.quantity || 1),

            discount: Math.max(
              0,
              Math.round(
                (
                  Number(item.originalPrice ?? item.price) -
                  Number(item.price)
                ) * 100
              ) / 100
            ),
          })),
        });
      }
    } catch (error) {
      console.error("Checkout analytics error:", error);
    }

    navigate("/checkout");
  };

  /* ================= RENDER ================= */

  return (
    <Container dir={i18n.dir()}>

      {/* BUNDLE DISCOUNT SUMMARY */}

      {hasBundleDiscount && (
        <BundleSummary>

          <SummaryRow>
            <SummaryLabel>
              {props.t("bundle.subtotalBeforeDiscount", {
                defaultValue: "Subtotal",
              })}
            </SummaryLabel>

            <SummaryPrice>
              <CurrencyPrice
                price={originalSubtotal}
              />
            </SummaryPrice>
          </SummaryRow>

          <SavingsRow>
            <SummaryLabel>
              {props.t("bundle.bundleDiscount", {
                defaultValue: "Bundle discount",
              })}
            </SummaryLabel>

            <SummaryPrice>
              <bdi>
                −<CurrencyPrice price={bundleSavings} />
              </bdi>
            </SummaryPrice>
          </SavingsRow>

        </BundleSummary>
      )}

      {/* FINAL TOTAL */}

      <TotalRow>
        <TotalLabel>
          {props.t("common.total")}
        </TotalLabel>

        <TotalPrice>
          <CurrencyPrice price={subtotal.toFixed(2)} />
        </TotalPrice>
      </TotalRow>

      {/* SHIPPING */}

      <Shipping>
        <bdi>
          <ShippingIcon>📦</ShippingIcon>

          <ShippingText>
            {props.t("shoppingCart.freeExpressTo")}{" "}
            {savedCountry &&
              props.t(`countries.${savedCountry}`)}
          </ShippingText>
        </bdi>
      </Shipping>

      {/* CONTINUE SHOPPING */}

      <ContinueButton
        type="button"
        onClick={() => navigate("/")}
      >
        {props.t("common.continueShopping")}
      </ContinueButton>

      {/* CHECKOUT */}

      <CheckoutButton
        type="button"
        onClick={navigateToCheckout}
        disabled={!cartItems.length}
      >
        <LockOutlinedIcon />

        <span>
          {props.t("common.checkout")}
        </span>
      </CheckoutButton>

    </Container>
  );
}

export default ProductSubtotalSlideOut;


/* ============================================================
   CONTAINER
============================================================ */

const Container = styled.div`
  width: 100%;

  padding: 22px 18px 18px;

  background: #f7f7f4;

  box-sizing: border-box;
`;


/* ============================================================
   BUNDLE SUMMARY
============================================================ */

const BundleSummary = styled.div`
  width: 100%;

  display: flex;
  flex-direction: column;

  gap: 12px;

  padding-bottom: 16px;
  margin-bottom: 18px;

  border-bottom: 1px solid #e1ddd6;

  box-sizing: border-box;
`;


/* ============================================================
   SUMMARY ROW
============================================================ */

const SummaryRow = styled.div`
  width: 100%;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 12px;

  font-size: 13px;
  line-height: 1.4;

  color: #777;
`;


/* ============================================================
   SUMMARY LABEL
============================================================ */

const SummaryLabel = styled.span`
  flex: 1;

  min-width: 0;

  overflow-wrap: anywhere;
`;


/* ============================================================
   SUMMARY PRICE
============================================================ */

const SummaryPrice = styled.span`
  flex: 0 0 auto;

  white-space: nowrap;
`;


/* ============================================================
   SAVINGS ROW
============================================================ */

const SavingsRow = styled(SummaryRow)`
  color: #52734d;

  font-weight: 500;
`;


/* ============================================================
   TOTAL
============================================================ */

const TotalRow = styled.div`
  width: 100%;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 15px;
`;


/* ============================================================
   TOTAL LABEL
============================================================ */

const TotalLabel = styled.h2`
  margin: 0;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 30px;
  font-weight: 400;

  line-height: 1;

  color: #222;
`;


/* ============================================================
   TOTAL PRICE
============================================================ */

const TotalPrice = styled.div`
  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 25px;
  font-weight: 400;

  line-height: 1;

  color: #222;

  white-space: nowrap;
`;


/* ============================================================
   SHIPPING
============================================================ */

const Shipping = styled.div`
  display: flex;
  align-items: center;

  gap: 8px;

  margin-top: 18px;

  color: #6d6d6d;
`;


/* ============================================================
   SHIPPING ICON
============================================================ */

const ShippingIcon = styled.span`
  font-size: 16px;

  line-height: 1;

  margin-inline-end: 6px;
`;


/* ============================================================
   SHIPPING TEXT
============================================================ */

const ShippingText = styled.span`
  font-size: 14px;

  line-height: 1.2;
`;


/* ============================================================
   CONTINUE SHOPPING
============================================================ */

const ContinueButton = styled.button`
  width: 100%;
  height: 52px;
  text-transform: uppercase;
  margin-top: 20px;

  border: 2px solid #53452f;

  background: #ede4d5;

  color: #3e322c;

  font-size: 13px;
  font-weight: 500;

  letter-spacing: 0.3px;

  cursor: pointer;

  transition:
    background 0.2s ease,
    color 0.2s ease;

  &:hover {
      background: #f4eee2;

  }
`;


/* ============================================================
   CHECKOUT
============================================================ */

const CheckoutButton = styled.button`
  width: 100%;
  height: 52px;
  text-transform: uppercase;
  margin-top: 8px;

  display: flex;
  align-items: center;
  justify-content: center;

  gap: 12px;

  border: 1px solid #111;

  background: #111;

  color: #fff;

  font-size: 13px;
  font-weight: 500;

  letter-spacing: 0.3px;

  cursor: pointer;

  transition:
    background 0.2s ease,
    color 0.2s ease;

  svg {
    font-size: 21px;
  }

  &:hover:not(:disabled) {
    background: #2f2f2f;
  }

  &:active:not(:disabled) {
    transform: translateY(1px);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;