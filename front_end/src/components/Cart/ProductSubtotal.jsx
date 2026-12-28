import React from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import CurrencyPrice from "../../../common/CurrencyPrice";
import { getCartTotals } from "../../utilis/cartUtils";
import { useSelector } from "react-redux";

function ProductSubtotal(props) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const cartItems = props.cartItems || [];
 const selectedCurrency = useSelector(
    (state) => state.currency.selectedCurrency
  );
  /* ================= CART TOTALS ================= */

  const {
    subtotal,
    bundleSavings,
  } = getCartTotals(cartItems);

  const originalSubtotal =
    Math.round((subtotal + bundleSavings) * 100) / 100;

  const hasBundleDiscount = bundleSavings > 0;

  const shippingPrice = 0;

  const total =
    Math.round((subtotal + shippingPrice) * 100) / 100;

  /* ================= CHECKOUT ================= */

  const navigateTo = () => {
    if (!cartItems.length) return;

    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", "begin_checkout", {
          currency: selectedCurrency,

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
      <Summary>

        {/* HEADER */}

        <Title>
          {t("common.orderSummary")}
        </Title>

        {/* TOTALS */}

        <Totals>

          {/* SHIPPING */}

          <Row>
            <Label>
              {t("common.shipping")}
            </Label>

            <Value>
              <CurrencyPrice price={shippingPrice} />
            </Value>
          </Row>

          {/* SUBTOTAL BEFORE DISCOUNT */}

          <Row>
            <Label>
              {t("common.subtotal")}
            </Label>

            <Value>
              <CurrencyPrice
                price={
                  hasBundleDiscount
                    ? originalSubtotal
                    : subtotal
                }
              />
            </Value>
          </Row>

          {/* BUNDLE DISCOUNT */}

          {hasBundleDiscount && (
            <DiscountRow>
              <DiscountLabel>
                {t("offersSection.bundleDiscount", {
                  defaultValue: "Bundle discount",
                })}
              </DiscountLabel>

              <DiscountValue>
                <bdi>
                  −<CurrencyPrice price={bundleSavings} />
                </bdi>
              </DiscountValue>
            </DiscountRow>
          )}

          {/* FINAL TOTAL */}

          <TotalRow>
            <Label>
              {t("common.total")}
            </Label>

            <TotalValue>
              <CurrencyPrice price={total.toFixed(2)} />
            </TotalValue>
          </TotalRow>

        </Totals>

        {/* CHECKOUT */}

        <CheckoutButton
          type="button"
          onClick={navigateTo}
          disabled={!cartItems.length}
        >
          {t("common.checkout")}
        </CheckoutButton>

        <SecureText>
          {t("footer.payment.secure")}
        </SecureText>

      </Summary>
    </Container>
  );
}

export default ProductSubtotal;


/* ============================================================
   CONTAINER
============================================================ */

const Container = styled.div`
  width: 100%;
`;


/* ============================================================
   SUMMARY
============================================================ */

const Summary = styled.div`
  width: 100%;

  box-sizing: border-box;

  padding: 15px 32px;

  background: #fff;

  border: 1px solid #e8e3dc;

  @media (max-width: 500px) {
    padding: 25px 20px;
  }
`;


/* ============================================================
   TITLE
============================================================ */

const Title = styled.h2`
  margin: 0;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 23px;

  font-weight: 400;

  line-height: 1.3;

  color: #1c1c1c;
`;


/* ============================================================
   TOTALS
============================================================ */

const Totals = styled.div`
  margin-top: 30px;

  padding: 20px 0;

  border-top: 1px solid #ebe7e1;

  border-bottom: 1px solid #ebe7e1;
`;


/* ============================================================
   ROW
============================================================ */

const Row = styled.div`
  display: flex;

  align-items: center;

  justify-content: space-between;

  gap: 20px;

  &:first-child {
    margin-bottom: 15px;
  }
`;


/* ============================================================
   LABEL
============================================================ */

const Label = styled.span`
  min-width: 0;

  font-size: 12px;

  letter-spacing: 0.3px;

  color: #777169;

  overflow-wrap: anywhere;
`;


/* ============================================================
   VALUE
============================================================ */

const Value = styled.span`
  flex: 0 0 auto;

  font-size: 13px;

  color: #333;

  white-space: nowrap;
`;


/* ============================================================
   BUNDLE DISCOUNT ROW
============================================================ */

const DiscountRow = styled(Row)`
  margin-top: 12px;

  color: #52734d;
`;


/* ============================================================
   DISCOUNT LABEL
============================================================ */

const DiscountLabel = styled(Label)`
  color: #52734d;

  font-weight: 500;
`;


/* ============================================================
   DISCOUNT VALUE
============================================================ */

const DiscountValue = styled(Value)`
  color: #52734d;

  font-weight: 500;
`;


/* ============================================================
   TOTAL ROW
============================================================ */

const TotalRow = styled(Row)`
  margin-top: 18px;

  padding-top: 16px;

  border-top: 1px solid #ebe7e1;
`;


/* ============================================================
   TOTAL VALUE
============================================================ */

const TotalValue = styled.span`
  flex: 0 0 auto;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 18px;

  color: #181818;

  white-space: nowrap;
`;


/* ============================================================
   CHECKOUT BUTTON
============================================================ */

const CheckoutButton = styled.button`
  width: 100%;

  height: 50px;

  margin-top: 25px;

  border: 1px solid #1b1b1b;

  background: #1b1b1b;

  color: #fff;

  font-size: 11px;

  font-weight: 600;

  letter-spacing: 2px;

  text-transform: uppercase;

  cursor: pointer;

  transition:
    background 0.25s ease,
    color 0.25s ease,
    border-color 0.25s ease;

  &:hover:not(:disabled) {
    background: #fff;

    color: #1b1b1b;

    border-color: #1b1b1b;
  }

  &:active:not(:disabled) {
    transform: translateY(1px);
  }

  &:disabled {
    opacity: 0.5;

    cursor: not-allowed;
  }
`;


/* ============================================================
   SECURE TEXT
============================================================ */

const SecureText = styled.div`
  margin-top: 14px;

  text-align: center;

  font-size: 11px;

  letter-spacing: 1.2px;

  text-transform: uppercase;

  color: #a29a91;
`;