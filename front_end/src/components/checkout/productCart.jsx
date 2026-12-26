import React, { useContext, useMemo, useState } from "react";
import styled from "styled-components";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { OrderContext } from "../../App";
import CurrencyPrice from "../../../common/CurrencyPrice";

import {
  groupCartItems,
  getCartTotals,
} from "../../utilis/cartUtils";

function ProductCart() {
  const { formData } = useContext(OrderContext);
  const { t, i18n } = useTranslation();

  const cartItems = useSelector(
    (state) => state.cart.cartItems
  );

  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState("");

  /* ================= CART GROUPS ================= */

  const groups = useMemo(
    () => groupCartItems(cartItems || []),
    [cartItems]
  );

  const { subtotal, bundleSavings } = useMemo(
    () => getCartTotals(cartItems || []),
    [cartItems]
  );

  const originalSubtotal =
    Math.round((subtotal + bundleSavings) * 100) / 100;

  const shippingPrice = Number(
    formData?.shippingPrice || 0
  );

  const finalTotal =
    Math.round((subtotal + shippingPrice) * 100) / 100;

  /* ================= TRANSLATION HELPERS ================= */

  const getDiscountLabel = (percentage) => {
    return [
      t("offersSection.extraDiscount", {
        defaultValue: "Extra",
        returnEmptyString: true,
      }),

      `${percentage}%`,

      t("offersSection.off", {
        defaultValue: "off",
      }),
    ]
      .filter(Boolean)
      .join(" ");
  };

  const getItemsLabel = (quantity) => {
    return `${quantity} ${
      Number(quantity) === 1
        ? t("offersSection.items_one", {
            defaultValue: "Item",
          })
        : t("offersSection.items_other", {
            defaultValue: "Items",
          })
    }`;
  };

  /* ================= COUPON ================= */

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) {
      setCouponError(
        t("common.please_enter_coupon_code")
      );

      return;
    }

    setCouponError(
      t("common.couponUnavailable", {
        defaultValue:
          "Coupon codes are currently unavailable.",
      })
    );
  };

  /* ================= PRODUCT RENDER ================= */

  const renderProduct = (item, isBundle = false) => {
    const attributes =
      item?.selectedSku?.attributes || {};

    const attributeValues = Object.values(attributes);

    const image =
      attributeValues.find(
        (attribute) => attribute?.image
      )?.image ||
      attributeValues.find(
        (attribute) => attribute?.sku_image
      )?.sku_image ||
      item?.selectedSku?.image ||
      item?.selectedSku?.images?.[0] ||
      "";

    const productName =
      item?.name?.[i18n.language] ||
      item?.name?.[i18n.language?.split("-")[0]] ||
      item?.name?.en ||
      "";

    const variant = attributeValues
      .map(
        (attribute) =>
          attribute?.definitionName ||
          attribute?.value
      )
      .filter(Boolean)
      .join(" · ");

    const quantity = Number(item.quantity || 0);

    const price = Number(item.price || 0);

    const originalPrice = Number(
      item.originalPrice ?? item.price ?? 0
    );

    const itemTotal =
      Math.round(price * quantity * 100) / 100;

    const originalItemTotal =
      Math.round(originalPrice * quantity * 100) / 100;

    const hasDiscount =
      isBundle && originalPrice > price;

    const discountPercentage = hasDiscount
      ? Math.round(
          ((originalPrice - price) / originalPrice) * 100
        )
      : 0;

      
    return (
      <div
        className="child-container"
        key={
          item.bundleId
            ? `${item.bundleId}-${item.cartIndex}`
            : `${item.id}-${item.cartIndex}`
        }
      >
        {/* PRODUCT IMAGE */}

        <div className="img-container">
          {image && (
            <img
              src={image}
              alt={productName || "Product"}
              loading="lazy"
            />
          )}

          <div className="quantity">
            <span>{quantity}</span>
          </div>
        </div>

        {/* PRODUCT INFORMATION */}

        <div className="product-info">
          <span className="product-title">
            {productName}
          </span>

          {variant && (
            <span className="product-variant">
              {variant}
            </span>
          )}

          {hasDiscount && (
            <span className="discount-label">
              {getDiscountLabel(discountPercentage)}
            </span>
          )}
        </div>

        {/* PRODUCT PRICE */}

        <div className="price-wrapper">
          <span className="price">
            <CurrencyPrice
              price={itemTotal.toFixed(2)}
            />
          </span>

          {hasDiscount && (
            <span className="original-price">
              <CurrencyPrice
                price={originalItemTotal.toFixed(2)}
              />
            </span>
          )}
        </div>
      </div>
    );
  };

  /* ================= MAIN RENDER ================= */

  return (
    <Container dir={i18n.dir()}>

      {/* HEADER */}

      <div className="header-container">
        <div>
          <LogoLink to="/" aria-label="Enouza home">
            <BrandLogo>
              <img
                src="https://res.cloudinary.com/dzpzy1o1y/image/upload/f_auto,q_auto,w_240/v1791076399/enouza_logo_black_vpsxgw.png"
                alt="ENOUZA"
                width="160"
                height="auto"
                fetchPriority="high"
              />
                            <span>NOUZA</span>

            </BrandLogo>
          </LogoLink>
        </div>
      </div>

      <Wrapper>

        {/* PRODUCTS */}

        <div className="product-container">
          {groups.map((group) => {

            /* NORMAL PRODUCT */

            if (!group.isBundle) {
              return renderProduct(
                group.items[0],
                false
              );
            }

            /* BUNDLE GROUP */

            return (
              <BundleGroup key={group.id}>

                {/* BUNDLE HEADER */}

                <BundleHeader>
                  <BundleTitle>
                    {group.itemsPerBundle === 2
                      ? t("offersSection.duoOffer", {
                          defaultValue: "Duo Offer",
                        })
                      : t("offersSection.bundleOffer", {
                          defaultValue: "Holiday Offer",
                        })}
                  </BundleTitle>

                  <BundleCount>
                    {getItemsLabel(group.quantity)}
                  </BundleCount>
                </BundleHeader>

                {/* BUNDLE ITEMS */}

                <BundleProducts>
                  {group.items.map((item) =>
                    renderProduct(item, true)
                  )}
                </BundleProducts>

                {/* BUNDLE FOOTER */}

                <BundleFooter>
                  {group.savings > 0 && (
                    <BundleSavings>
                      <span>
                        {t("offersSection.bundleSavings", {
                          defaultValue: "Bundle Savings",
                        })}
                      </span>

                      <CurrencyPrice
                        price={group.savings}
                      />
                    </BundleSavings>
                  )}

                  <BundleTotal>
                    <span>
                      {t("offersSection.bundleTotal", {
                        defaultValue: "Bundle Total",
                      })}
                    </span>

                    <CurrencyPrice
                      price={group.subtotal}
                    />
                  </BundleTotal>
                </BundleFooter>

              </BundleGroup>
            );
          })}
        </div>

        {/* COUPON */}

        <div
          className="discount-wrapper"
          dir={i18n.dir()}
        >
          <div className="discount">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => {
                setCouponCode(e.target.value);
                setCouponError("");
              }}
              placeholder={t("common.enterCouponCode")}
            />

            <button
              type="button"
              onClick={handleApplyCoupon}
            >
              {t("common.apply")}
            </button>
          </div>

          {couponError && (
            <span className="coupon-error">
              {couponError}
            </span>
          )}
        </div>

        {/* ORDER TOTALS */}

        <Totals dir={i18n.dir()}>

          {/* SUBTOTAL BEFORE DISCOUNT */}

          <div>
            <span>{t("common.subtotal")}</span>

            <span>
              <CurrencyPrice
                price={originalSubtotal.toFixed(2)}
              />
            </span>
          </div>

          {/* BUNDLE DISCOUNT */}

          {bundleSavings > 0 && (
            <div className="discount-total">
              <span>
                {t("offersSection.bundleDiscount", {
                  defaultValue: "Bundle Discount",
                })}
              </span>

              <span>
                <bdi>
                  −<CurrencyPrice
                    price={bundleSavings.toFixed(2)}
                  />
                </bdi>
              </span>
            </div>
          )}

          {/* SHIPPING */}

          <div>
            <span>{t("common.shipping")}</span>

            <span>
              <CurrencyPrice
                price={shippingPrice.toFixed(2)}
              />
            </span>
          </div>

          {/* FINAL TOTAL */}

          <div className="Total-price">
            <span>{t("common.total")}</span>

            <span>
              <CurrencyPrice
                price={finalTotal.toFixed(2)}
              />
            </span>
          </div>

        </Totals>
      </Wrapper>
    </Container>
  );
}

export default ProductCart;



const LogoLink = styled(Link)`
  display: inline-flex;
  flex-shrink: 0;

  @media (max-width: 860px) {
    margin:auto;
  }
`;

const BrandLogo = styled.div`
  display: flex;
  align-items: center;
  color: #20201d;
  font: 26px / 1 Georgia, serif;
  letter-spacing: 0.15em;

  img {
    display: block;
    width: 26px;
  }

  @media (max-width: 420px) {
    font-size: 22px;

    img {
      width: 22px;
    }
  }
`;


/* =========================
   CHECKOUT CONTAINER
========================= */

const Container = styled.div`
  position: sticky;
  top: 0;

  height: 100%;

  display: flex;
  flex-direction: column;

  background: #f7f5f0;

  .checkout {
    color: #1d1c1a;

    font-size: 17px;
    font-weight: 500;

    letter-spacing: 1.2px;
    text-transform: uppercase;
  }

  .header-container {
    min-height: 73px;

    display: flex;
    align-items: center;

    padding: 0 15%;

    background: #f7f5f0;
    border-bottom: 1px solid #e4ded4;

  }

  .header-container > div {
    width: 100%;
  }

  @media (max-width: 900px) {
    position: relative;

    height: auto;
    min-height: auto;

    border-left: none;

    .header-container {
      min-height: 68px;
      padding: 0 20px;
    }

    .checkout {
      font-size: 15px;
      letter-spacing: 1px;
    }
  }

  @media (max-width: 500px) {
    .header-container {
      min-height: 62px;
      padding: 0 16px;
    
    }

    .checkout {
      font-size: 14px;
      letter-spacing: 0.8px;
    }
  }
`;


/* =========================
   CONTENT
========================= */

const Wrapper = styled.div`
  width: 100%;
  max-width: 620px;

  margin: 0 auto;
  padding: 30px 8%;

  box-sizing: border-box;

  .product-container {
    max-height: 320px;

    overflow-y: auto;
    overflow-x: hidden;

    border-bottom: 1px solid #e4ded4;

    padding: 4px 0;

    scrollbar-width: thin;
    scrollbar-color: #ded4c4 transparent;
  }

  .product-container::-webkit-scrollbar {
    width: 4px;
  }

  .product-container::-webkit-scrollbar-track {
    background: transparent;
  }

  .product-container::-webkit-scrollbar-thumb {
    background: #ded4c4;
  }

  /* PRODUCT */

  .child-container {
    display: grid;

    grid-template-columns:
      74px
      minmax(0, 1fr)
      auto;

    align-items: center;
    gap: 16px;

    padding: 18px 0;

    border-bottom: 1px solid #e4ded4;
  }

  .child-container:last-child {
    border-bottom: none;
  }

  /* PRODUCT IMAGE */

  .img-container {
    position: relative;

    width: 74px;
    height: 88px;

    background: #ffffff;

    border: 1px solid #e4ded4;

    box-sizing: border-box;
  }

  .product-container img {
    width: 100%;
    height: 100%;

    display: block;

    object-fit: cover;
  }

  /* QUANTITY */

  .quantity {
    position: absolute;

    top: -8px;
    inset-inline-end: -8px;

    min-width: 18px;
    height: 18px;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 0 2px;

    background: #1d1c1a;
    color: #ffffff;

    border: 2px solid #ffffff;
    border-radius: 50%;

    font-size: 11px;
    font-weight: 500;
  }

  /* PRODUCT INFORMATION */

  .product-info {
    min-width: 0;

    display: flex;
    flex-direction: column;

    align-items: flex-start;

    gap: 5px;
  }

  .product-title {
    width: 100%;
    min-width: 0;

    color: #1d1c1a;

    font-size: 14px;
    font-weight: 400;

    line-height: 1.5;

    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .product-variant {
    color: #91887c;

    font-size: 11px;

    line-height: 1.4;

    overflow-wrap: anywhere;
  }

  /* PRICE */

  .price-wrapper {
    display: flex;
    flex-direction: column;

    align-items: flex-end;

    gap: 5px;
  }

  .price {
    color: #1d1c1a;

    font-size: 14px;
    font-weight: 500;

    white-space: nowrap;
  }

  .original-price {
    color: #999;

    font-size: 11px;

    text-decoration: line-through;

    white-space: nowrap;
  }

  .discount-label {
    display: inline-flex;

    padding: 4px 7px;

    background: #f1e9dd;

    color: #795e3e;

    font-size: 10px;
    font-weight: 500;

    line-height: 1.4;
  }

  /* =========================
     DISCOUNT
  ========================= */

  .discount-wrapper {
    margin: 28px 0;
  }

  .discount {
    display: flex;
    align-items: center;
  }

  .discount input {
    flex: 1;
    min-width: 0;

    height: 52px;

    padding: 0 16px;

    background: #ffffff;
    color: #1d1c1a;

    font-size: 16px;

    border: 1px solid #e4ded4;
    border-inline-end: none;
    border-radius: 0;

    outline: none;

    box-sizing: border-box;

    transition: border-color 0.25s ease;
  }

  .discount input::placeholder {
    color: #77736b;
  }

  .discount input:focus {
    border-color: #b39a76;
  }

  .discount button {
    width: 105px;
    height: 52px;

    display: flex;
    align-items: center;
    justify-content: center;

    background: #1d1c1a;
    color: #ffffff;

    border: none;

    font-size: 12px;
    font-weight: 500;

    letter-spacing: 1px;
    text-transform: uppercase;

    white-space: nowrap;

    cursor: pointer;

    transition: background 0.25s ease;
  }

  .discount button:not(:disabled):hover {
    background: #3a332d;
  }

  .discount button:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .coupon-error,
  .coupon-success {
    display: block;

    margin-top: 9px;

    font-size: 12px;
  }

  .coupon-error {
    color: #b85c5c;
  }

  .coupon-success {
    color: #5d7a5d;
  }

  /* =========================
     MOBILE
  ========================= */

  @media (max-width: 900px) {
    max-width: none;

    padding: 24px 20px;

    .product-container {
      max-height: 350px;
    }
  }

  @media (max-width: 500px) {
    padding: 20px 16px 28px;

    .product-container {
      max-height: 310px;
    }

    .child-container {
      grid-template-columns:
        64px
        minmax(0, 1fr)
        auto;

      gap: 12px;

      padding: 15px 0;
    }

    .img-container {
      width: 64px;
      height: 76px;
    }

    .product-title {
      font-size: 13px;
    }

    .product-variant {
      font-size: 10px;
    }

    .price {
      font-size: 13px;
    }

    .original-price {
      font-size: 10px;
    }

    .discount-label {
      font-size: 9px;
      padding: 3px 5px;
    }

    .discount-wrapper {
      margin: 24px 0;
    }

    .discount input {
      height: 50px;

      padding: 0 12px;

      font-size: 16px;
    }

    .discount button {
      width: auto;
      height: 50px;

      padding: 0 14px;

      font-size: 11px;
    }
  }
`;


/* =========================
   BUNDLE GROUP
========================= */

const BundleGroup = styled.div`
  width: 100%;
  min-width: 0;

  margin: 12px 0;

  background: #fff;

  border: 1px solid #ded3c3;

  box-sizing: border-box;

  &:first-child {
    margin-top: 4px;
  }
`;


/* =========================
   BUNDLE HEADER
========================= */

const BundleHeader = styled.div`
  display: flex;

  align-items: center;
  justify-content: space-between;

  flex-wrap: wrap;

  gap: 8px;

  padding: 12px 14px;

  background: #f1e9dd;

  border-bottom: 1px solid #ded3c3;

  @media (max-width: 500px) {
    padding: 10px 12px;
  }
`;


/* =========================
   BUNDLE TITLE
========================= */

const BundleTitle = styled.span`
  color: #795e3e;

  font-size: 11px;
  font-weight: 600;

  text-transform: uppercase;
  letter-spacing: 0.6px;

  @media (max-width: 500px) {
    font-size: 10px;
  }
`;


/* =========================
   BUNDLE COUNT
========================= */

const BundleCount = styled.span`
  color: #958779;

  font-size: 11px;

  @media (max-width: 500px) {
    font-size: 10px;
  }
`;


/* =========================
   BUNDLE PRODUCTS
========================= */

const BundleProducts = styled.div`
  padding: 0 14px;

  min-width: 0;

  box-sizing: border-box;

  .child-container:last-child {
    border-bottom: none;
  }

  @media (max-width: 500px) {
    padding: 0 10px;
  }
`;


/* =========================
   BUNDLE FOOTER
========================= */

const BundleFooter = styled.div`
  display: flex;
  flex-direction: column;

  gap: 10px;

  padding: 14px;

  background: #faf8f4;

  border-top: 1px solid #ded3c3;

  @media (max-width: 500px) {
    padding: 12px;
    gap: 8px;
  }
`;


/* =========================
   BUNDLE SAVINGS
========================= */

const BundleSavings = styled.div`
  display: flex;

  align-items: center;
  justify-content: space-between;

  gap: 12px;

  color: #52734d;

  font-size: 12px;

  @media (max-width: 500px) {
    font-size: 11px;
  }
`;


/* =========================
   BUNDLE TOTAL
========================= */

const BundleTotal = styled.div`
  display: flex;

  align-items: center;
  justify-content: space-between;

  gap: 12px;

  color: #1d1c1a;

  font-size: 14px;
  font-weight: 500;

  @media (max-width: 500px) {
    font-size: 13px;
  }
`;


/* =========================
   TOTALS
========================= */

const Totals = styled.div`
  margin-top: 10px;

  border-top: 1px solid #e4ded4;
  border-bottom: 1px solid #e4ded4;

  padding: 18px 0 8px;

  background: transparent;

  & > div {
    display: flex;

    align-items: center;
    justify-content: space-between;

    gap: 12px;

    padding: 9px 0;

    color: #77736b;

    font-size: 14px;
  }

  & > div > span:last-child {
    color: #1d1c1a;
    font-weight: 400;

    white-space: nowrap;
  }

  .discount-total {
    color: #5d7a5d;
  }

  .discount-total > span:last-child {
    color: #5d7a5d;
  }

  .Total-price {
    margin-top: 12px;

    padding: 18px 0 14px;

    border-top: 1px solid #e4ded4;

    color: #1d1c1a;

    font-size: 18px;
    font-weight: 500;
  }

  .Total-price > span:last-child {
    font-size: 24px;
    font-weight: 500;

    letter-spacing: -0.5px;
  }

  @media (max-width: 500px) {
    padding-top: 14px;

    & > div {
      font-size: 13px;
    }

    .Total-price {
      margin-top: 10px;

      padding-top: 16px;

      font-size: 16px;
    }

    .Total-price > span:last-child {
      font-size: 22px;
    }
  }
`;