
import React, {
  useLayoutEffect,
  useEffect,
  useMemo,
} from "react";

import styled from "styled-components";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import {
  removeFromCart,
  addQuantity,
  subtractQuantity,
} from "../../features/cartSlice";

import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";

import EmptyCart from "./EmptyCart";
import ProductSubtotal from "./ProductSubtotal";
import SEO from "../SEO/SEO";
import CurrencyPrice from "../../../common/CurrencyPrice";

import {
  groupCartItems,
  canIncreaseCartItems,
  getCartTotals,
} from "../../utilis/cartUtils";

function ShoppingCart() {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();

  const cartItems = useSelector(
    (state) => state.cart.cartItems
  );
 const selectedCurrency = useSelector(
    (state) => state.currency.selectedCurrency
  );
  const groups = useMemo(
    () => groupCartItems(cartItems),
    [cartItems]
  );

  const totals = useMemo(
    () => getCartTotals(cartItems),
    [cartItems]
  );

  /* ================= SCROLL ================= */

  useLayoutEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
    });
  }, []);

  /* ================= ANALYTICS ================= */

 /* ================= ANALYTICS ================= */

useEffect(() => {
  if (!cartItems.length) return;

  try {
    trackViewCart({
      currency: selectedCurrency,

      value: Number(totals.subtotal),

      items: cartItems.map((item) => ({
        productId:
          item?.selectedSku?.sku_attr ||
          item?.id,

        name:
          typeof item?.name === "string"
            ? item.name
            : item?.name?.en || "Product",

        price: Number(item?.price || 0),

        quantity: Number(item?.quantity || 1),
      })),
    });
  } catch (error) {
    console.error("View cart tracking failed", error);
  }
}, [cartItems, totals.subtotal, selectedCurrency]);

  /* ================= QUANTITY CONTROL ================= */

  const renderQuantity = ({
    index,
    quantity,
    canIncrease,
    canDecrease,
    isBundle = false,
  }) => (
    <Quantity>
      <QuantityButton
        type="button"
        disabled={!canDecrease}
        aria-label={
          isBundle
            ? t("offersSection.decreaseQuantity", {
                defaultValue: "Decrease offer quantity",
              })
            : t("common.decreaseQuantity", {
                defaultValue: "Decrease quantity",
              })
        }
        onClick={() =>
          dispatch(subtractQuantity(index))
        }
      >
        −
      </QuantityButton>

      <QuantityValue aria-live="polite">
        {quantity}
      </QuantityValue>

      <QuantityButton
        type="button"
        disabled={!canIncrease}
        aria-label={
          isBundle
            ? t("offersSection.increaseQuantity", {
                defaultValue: "Increase offer quantity",
              })
            : t("common.increaseQuantity", {
                defaultValue: "Increase quantity",
              })
        }
        onClick={() =>
          dispatch(addQuantity(index))
        }
      >
        +
      </QuantityButton>
    </Quantity>
  );

  /* ================= PRODUCT RENDER ================= */

  const renderProduct = (
    item,
    isBundle = false
  ) => {
    const index = item.cartIndex;

    const quantity = Number(
      item.quantity || 0
    );

    const price = Number(
      item.price || 0
    );

    const originalPrice = Number(
      item.originalPrice ?? price
    );

    const productName =
      typeof item.name === "string"
        ? item.name
        : item.name?.[i18n.language] ||
          item.name?.[
            i18n.language.split("-")[0]
          ] ||
          item.name?.en ||
          "";

    const attributes =
      item.selectedSku?.attributes || {};

    const attributeValues =
      Object.values(attributes);

    const variant = attributeValues
      .map(
        (attribute) =>
          attribute?.definitionName ||
          attribute?.value
      )
      .filter(Boolean)
      .join(" · ");

    const image =
      attributeValues.find(
        (attribute) => attribute?.image
      )?.image ||
      attributeValues.find(
        (attribute) => attribute?.sku_image
      )?.sku_image ||
      item.selectedSku?.image ||
      item.selectedSku?.images?.[0] ||
      "";

    const hasDiscount =
      isBundle && originalPrice > price;

    const discountPercentage = hasDiscount
      ? Math.round(
          ((originalPrice - price) /
            originalPrice) *
            100
        )
      : 0;

    const canIncrease =
      !isBundle &&
      canIncreaseCartItems(cartItems, [
        {
          ...item,
          quantity: 1,
        },
      ]);

    return (
      <ProductContainer
        key={
          item.bundleId
            ? `${item.bundleId}-${
                item.bundlePosition ?? index
              }`
            : `${item.id}-${index}`
        }
      >
        {/* PRODUCT IMAGE */}

        <ProductImage>
          {image && (
            <img
              src={image}
              alt={productName}
              loading="lazy"
            />
          )}
        </ProductImage>

        {/* PRODUCT INFORMATION */}

        <ProductInfo>
          <div>
            <ProductTop>
              <ProductName>
                {productName}
              </ProductName>

              {!isBundle && (
                <DeleteButton
                  type="button"
                  aria-label={t(
                    "common.removeProduct",
                    {
                      defaultValue:
                        "Remove product",
                    }
                  )}
                  onClick={() =>
                    dispatch(
                      removeFromCart(index)
                    )
                  }
                >
                  <DeleteOutlineIcon />
                </DeleteButton>
              )}
            </ProductTop>

            {(variant || item.size) && (
              <ProductVariant>
                {variant || item.size}
              </ProductVariant>
            )}

            {/* EXTRA DISCOUNT */}

            {hasDiscount && (
              <DiscountLabel>
                {[
                  t("offersSection.extraDiscount", {
                    defaultValue: "Extra",
                    returnEmptyString: true,
                  }),

                  `${discountPercentage}%`,

                  t("offersSection.off", {
                    defaultValue: "off",
                  }),
                ]
                  .filter(Boolean)
                  .join(" ")}
              </DiscountLabel>
            )}
          </div>

          {/* PRODUCT PRICE AND QUANTITY */}

          <ProductBottom>
            <PriceWrapper>
              <Price>
                <CurrencyPrice price={price} />
              </Price>

              {hasDiscount && (
                <OriginalPrice>
                  <CurrencyPrice
                    price={originalPrice}
                  />
                </OriginalPrice>
              )}
            </PriceWrapper>

            {isBundle ? (
              <BundleQuantity>
                × {quantity}
              </BundleQuantity>
            ) : (
              renderQuantity({
                index,
                quantity,
                canIncrease,
                canDecrease: quantity > 1,
              })
            )}
          </ProductBottom>
        </ProductInfo>
      </ProductContainer>
    );
  };

  /* ================= MAIN RENDER ================= */

  return (
    <Container>
      <SEO title="Shopping Cart" />

      {/* HEADER */}

      <Header>
        <Title>
          {t("common.shopping_cart")}
        </Title>

        <CartCount>
          {totals.quantity}{" "}
          {totals.quantity === 1
            ? t("common.item")
            : t("common.items")}
        </CartCount>

        <HeaderLine />
      </Header>

      {/* EMPTY CART */}

      {!cartItems.length ? (
        <EmptyWrapper>
          <EmptyCart t={t} />
        </EmptyWrapper>
      ) : (
        <Wrap dir={i18n.dir()}>
          {/* PRODUCTS */}

          <Wrapper>
            {groups.map((group) => {
              /* NORMAL PRODUCT */

              if (!group.isBundle) {
                return renderProduct(
                  group.items[0]
                );
              }

              const bundleIndex =
                group.items[0].cartIndex;

              /* BUNDLE OFFER */

              return (
                <BundleGroup key={group.id}>
                  <BundleProducts>
                    {group.items.map((item) =>
                      renderProduct(item, true)
                    )}
                  </BundleProducts>

                  {/* COMPACT BUNDLE SUMMARY */}

                  <BundleFooter>
                    <BundleSummaryRow>
                      <BundleHeaderInfo>
                        <BundleTitle>
                          {group.itemsPerBundle === 2
                            ? t("offersSection.duoOffer", {
                                defaultValue:
                                  "Duo offer",
                              })
                            : t("offersSection.bundleOffer", {
                                defaultValue:
                                  "Holiday offer",
                              })}
                        </BundleTitle>

                        <BundleItemCount>
                          {group.quantity}{" "}
                          {t("common.items")}
                        </BundleItemCount>
                      </BundleHeaderInfo>

                      {renderQuantity({
                        index: bundleIndex,

                        quantity:
                          group.bundleQuantity,

                        canIncrease:
                          group.canIncrease,

                        canDecrease:
                          group.canDecrease,

                        isBundle: true,
                      })}
                    </BundleSummaryRow>

                    <BundleSummaryRow>
                      {group.savings > 0 && (
                        <BundleSavings>
                          {t(
                            "offersSection.bundleSavings",
                            {
                              defaultValue:
                                "You save",
                            }
                          )}{" "}
                          <CurrencyPrice
                            price={group.savings}
                          />
                        </BundleSavings>
                      )}

                      <BundlePriceWrapper>
                        {group.savings > 0 && (
                          <OriginalPrice>
                            <CurrencyPrice
                              price={
                                group.originalTotal
                              }
                            />
                          </OriginalPrice>
                        )}

                        <BundleTotal>
                          <CurrencyPrice
                            price={group.subtotal}
                          />
                        </BundleTotal>
                      </BundlePriceWrapper>
                    </BundleSummaryRow>
                  </BundleFooter>

                  {/* REMOVE COMPLETE OFFER */}

                  <BundleActions>
                    <RemoveOffer
                      type="button"
                      onClick={() =>
                        dispatch(
                          removeFromCart(
                            bundleIndex
                          )
                        )
                      }
                    >
                      {t("offersSection.removeOffer", {
                        defaultValue:
                          "Remove offer",
                      })}
                    </RemoveOffer>
                  </BundleActions>
                </BundleGroup>
              );
            })}
          </Wrapper>

          {/* SUBTOTAL */}

          <SubtotalWrapper>
            <ProductSubtotal
              cartItems={cartItems}
              t={t}
            />
          </SubtotalWrapper>
        </Wrap>
      )}
    </Container>
  );
}

export default ShoppingCart;

/* ============================================================
   CONTAINER
============================================================ */

const Container = styled.main`
  width: 100%;
  min-height: 90vh;

  background: #faf9f7;
  color: #1b1b1b;

  padding: 55px 0 100px;

  box-sizing: border-box;

  @media (max-width: 1000px) {
    padding: 48px 0 80px;
  }

  @media (max-width: 700px) {
    padding: 38px 0 70px;
  }

  @media (max-width: 500px) {
    padding: 30px 0 55px;
  }

  @media (max-width: 360px) {
    padding: 26px 0 45px;
  }
`;

/* ============================================================
   HEADER
============================================================ */

const Header = styled.header`
  width: 100%;

  box-sizing: border-box;

  text-align: center;

  margin: 0 auto 55px;
  padding: 0 20px;

  @media (max-width: 1000px) {
    margin-bottom: 45px;
  }

  @media (max-width: 700px) {
    margin-bottom: 38px;
    padding: 0 16px;
  }

  @media (max-width: 500px) {
    margin-bottom: 30px;
  }
`;

const Title = styled.h1`
  margin: 0;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(27px, 4vw, 38px);

  font-weight: 400;
  line-height: 1.25;

  color: #222;
`;

const CartCount = styled.div`
  margin-top: 12px;

  color: #928a80;

  font-size: 12px;

  letter-spacing: 1px;

  @media (max-width: 500px) {
    margin-top: 9px;
    font-size: 11px;
  }
`;

const HeaderLine = styled.div`
  width: 42px;
  height: 1px;

  background: #b7a58d;

  margin: 20px auto 0;
`;

/* ============================================================
   MAIN LAYOUT
============================================================ */

const Wrap = styled.div`
  width: min(1180px, calc(100% - 60px));

  margin: 0 auto;

  display: grid;

  grid-template-columns:
    minmax(0, 1fr)
    minmax(300px, 350px);

  align-items: start;

  gap: 45px;

  box-sizing: border-box;

  @media (max-width: 1100px) {
    gap: 28px;

    grid-template-columns:
      minmax(0, 1fr)
      300px;
  }

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);

    gap: 24px;

    width: calc(100% - 40px);
  }

  @media (max-width: 550px) {
    width: calc(100% - 24px);
    gap: 18px;
  }

  @media (max-width: 360px) {
    width: calc(100% - 18px);
  }
`;

const Wrapper = styled.div`
  width: 100%;
  min-width: 0;

  background: #fff;

  border: 1px solid #ebe7e1;

  box-sizing: border-box;

  > article:last-child {
    border-bottom: none;
  }
`;

/* ============================================================
   PRODUCT CONTAINER
============================================================ */

const ProductContainer = styled.article`
  width: 100%;
  min-width: 0;

  display: flex;
  align-items: flex-start;

  gap: 24px;

  padding: 24px;

  border-bottom: 1px solid #ebe7e1;

  box-sizing: border-box;

  @media (max-width: 1000px) {
    padding: 20px;
    gap: 20px;
  }

  @media (max-width: 700px) {
    padding: 18px;
    gap: 16px;
  }

  @media (max-width: 550px) {
    padding: 14px;
    gap: 12px;
  }

  @media (max-width: 420px) {
    padding: 12px;
    gap: 10px;
  }

  @media (max-width: 350px) {
    padding: 10px;
    gap: 8px;
  }
`;

/* ============================================================
   PRODUCT IMAGE
============================================================ */

const ProductImage = styled.div`
  width: 125px;
  height: 150px;

  flex: 0 0 125px;

  background: #f5f2ed;

  overflow: hidden;

  img {
    width: 100%;
    height: 100%;

    display: block;

    object-fit: cover;

    transition: transform 0.5s ease;
  }

  &:hover img {
    transform: scale(1.035);
  }

  @media (max-width: 700px) {
    width: 105px;
    height: 125px;

    flex-basis: 105px;
  }

  @media (max-width: 550px) {
    width: 92px;
    height: 112px;

    flex-basis: 92px;
  }

  @media (max-width: 420px) {
    width: 82px;
    height: 100px;

    flex-basis: 82px;
  }

  @media (max-width: 350px) {
    width: 72px;
    height: 90px;

    flex-basis: 72px;
  }
`;

/* ============================================================
   PRODUCT INFO
============================================================ */

const ProductInfo = styled.div`
  flex: 1 1 auto;

  min-width: 0;
  min-height: 150px;

  display: flex;
  flex-direction: column;

  justify-content: space-between;

  box-sizing: border-box;

  @media (max-width: 700px) {
    min-height: 125px;
  }

  @media (max-width: 550px) {
    min-height: 112px;
  }

  @media (max-width: 420px) {
    min-height: 100px;
  }

  @media (max-width: 350px) {
    min-height: 90px;
  }
`;

const ProductTop = styled.div`
  width: 100%;
  min-width: 0;

  display: flex;
  align-items: flex-start;

  justify-content: space-between;

  gap: 10px;
`;

const ProductName = styled.h2`
  flex: 1 1 auto;

  min-width: 0;

  margin: 0;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 16px;
  font-weight: 400;
  line-height: 1.4;

  color: #222;

  overflow-wrap: anywhere;

  @media (max-width: 700px) {
    font-size: 15px;
  }

  @media (max-width: 550px) {
    font-size: 14px;
  }

  @media (max-width: 420px) {
    font-size: 13px;
  }

  @media (max-width: 350px) {
    font-size: 12px;
  }
`;

/* ============================================================
   DELETE BUTTON
============================================================ */

const DeleteButton = styled.button`
  width: 32px;
  height: 32px;

  flex: 0 0 32px;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 0;

  border: none;

  background: transparent;

  color: #969088;

  cursor: pointer;

  transition:
    color 0.25s ease,
    transform 0.25s ease;

  -webkit-tap-highlight-color: transparent;

  svg {
    font-size: 20px;
  }

  &:hover {
    color: #1b1b1b;
    transform: translateY(-1px);
  }

  &:active {
    transform: scale(0.94);
  }

  @media (max-width: 550px) {
    width: 28px;
    height: 28px;

    flex-basis: 28px;

    svg {
      font-size: 18px;
    }
  }

  @media (max-width: 350px) {
    width: 25px;
    height: 25px;

    flex-basis: 25px;

    svg {
      font-size: 17px;
    }
  }
`;

/* ============================================================
   PRODUCT VARIANT
============================================================ */

const ProductVariant = styled.div`
  margin-top: 7px;

  font-size: 10px;
  font-weight: 600;

  letter-spacing: 1.2px;
  text-transform: uppercase;

  color: #857d73;

  line-height: 1.6;

  overflow-wrap: anywhere;

  @media (max-width: 550px) {
    margin-top: 5px;

    font-size: 9px;
    letter-spacing: 0.8px;
  }

  @media (max-width: 350px) {
    font-size: 8px;
  }
`;

/* ============================================================
   PRODUCT BOTTOM
============================================================ */

const ProductBottom = styled.div`
  width: 100%;
  min-width: 0;

  display: flex;
  align-items: center;

  justify-content: space-between;

  flex-wrap: wrap;

  gap: 12px;

  margin-top: 14px;

  @media (max-width: 550px) {
    gap: 8px;
    margin-top: 10px;
  }

  @media (max-width: 350px) {
    margin-top: 8px;
  }
`;

/* ============================================================
   PRICE
============================================================ */

const PriceWrapper = styled.div`
  display: flex;
  align-items: center;

  flex-wrap: wrap;

  gap: 7px;

  min-width: 0;
`;

const Price = styled.span`
  flex: 0 1 auto;

  min-width: 0;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 16px;

  color: #242424;

  white-space: nowrap;

  @media (max-width: 550px) {
    font-size: 14px;
  }

  @media (max-width: 420px) {
    font-size: 13px;
  }

  @media (max-width: 350px) {
    font-size: 12px;
  }
`;

const OriginalPrice = styled.span`
  font-size: 12px;

  color: #8d877f;

  text-decoration: line-through;

  white-space: nowrap;

  @media (max-width: 550px) {
    font-size: 10px;
  }
`;

const DiscountLabel = styled.div`
  display: inline-flex;

  margin-top: 7px;

  color: #52734d;

  font-size: 11px;
  font-weight: 500;

  line-height: 1.4;

  @media (max-width: 550px) {
    font-size: 10px;
  }
`;

/* ============================================================
   QUANTITY
============================================================ */

const Quantity = styled.div`
  flex: 0 0 auto;

  display: flex;
  align-items: center;

  height: 34px;

  border: 1px solid #dcd7d0;

  background: #fff;

  box-sizing: border-box;

  @media (max-width: 550px) {
    height: 31px;
  }

  @media (max-width: 420px) {
    height: 29px;
  }

  @media (max-width: 350px) {
    height: 27px;
  }
`;

const QuantityButton = styled.button`
  width: 32px;
  height: 100%;

  padding: 0;

  border: none;

  background: transparent;

  color: #333;

  font-size: 17px;
  font-weight: 300;

  cursor: pointer;

  transition:
    background 0.2s ease,
    color 0.2s ease;

  -webkit-tap-highlight-color: transparent;

  &:hover:not(:disabled) {
    background: #f4f1ed;
    color: #000;
  }

  &:active:not(:disabled) {
    background: #eeeae4;
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid #9b815f;
    outline-offset: -2px;
  }

  @media (max-width: 550px) {
    width: 29px;
    font-size: 16px;
  }

  @media (max-width: 420px) {
    width: 26px;
    font-size: 15px;
  }

  @media (max-width: 350px) {
    width: 24px;
    font-size: 14px;
  }
`;

const QuantityValue = styled.span`
  min-width: 28px;

  padding: 0 2px;

  text-align: center;

  font-size: 12px;

  font-variant-numeric: tabular-nums;

  color: #292929;

  box-sizing: border-box;

  @media (max-width: 550px) {
    min-width: 25px;
    font-size: 11px;
  }

  @media (max-width: 420px) {
    min-width: 23px;
    font-size: 10px;
  }
`;

/* ============================================================
   BUNDLE GROUP
============================================================ */

const BundleGroup = styled.div`
  min-width: 0;

  padding: 16px;

  border-bottom: 1px solid #ebe7e1;

  box-sizing: border-box;

  background: #fff;

  &:last-child {
    border-bottom: none;
  }

  @media (max-width: 700px) {
    padding: 12px;
  }

  @media (max-width: 550px) {
    padding: 10px;
  }
`;

const BundleProducts = styled.div`
  width: 100%;
  min-width: 0;

  ${ProductContainer} {
    padding: 14px 8px;

    border-bottom: 1px solid #f0ede8;

    &:last-child {
      border-bottom: none;
    }
  }

  @media (max-width: 550px) {
    ${ProductContainer} {
      padding: 12px 4px;
    }
  }
`;

const BundleQuantity = styled.span`
  flex: 0 0 auto;

  color: #81786c;

  font-size: 12px;

  white-space: nowrap;

  @media (max-width: 550px) {
    font-size: 11px;
  }
`;

/* ============================================================
   BUNDLE SUMMARY
============================================================ */

const BundleFooter = styled.div`
  display: flex;
  flex-direction: column;

  gap: 16px;

  margin-top: 8px;

  padding: 18px;

  background: #f7f5f0;

  border: 1px solid #eee9e1;

  border-radius: 3px;

  box-sizing: border-box;

  @media (max-width: 550px) {
    padding: 12px;
    gap: 12px;
  }
`;

const BundleSummaryRow = styled.div`
  width: 100%;
  min-width: 0;

  display: flex;
  align-items: center;

  justify-content: space-between;

  flex-wrap: wrap;

  gap: 12px;

  @media (max-width: 550px) {
    gap: 8px;
  }
`;

const BundleHeaderInfo = styled.div`
  flex: 1 1 auto;

  min-width: 0;

  display: flex;
  flex-direction: column;

  gap: 5px;
`;

const BundleTitle = styled.span`
  color: #292929;

  font-size: 13px;
  font-weight: 500;

  line-height: 1.4;

  @media (max-width: 550px) {
    font-size: 12px;
  }
`;

const BundleItemCount = styled.span`
  font-size: 11px;

  color: #857d73;

  line-height: 1.4;

  @media (max-width: 550px) {
    font-size: 10px;
  }
`;

const BundleSavings = styled.div`
  color: #52734d;

  font-size: 12px;
  font-weight: 500;

  line-height: 1.5;

  @media (max-width: 550px) {
    font-size: 11px;
  }
`;

const BundlePriceWrapper = styled.div`
  margin-inline-start: auto;

  display: flex;
  align-items: center;

  flex-wrap: wrap;

  justify-content: flex-end;

  gap: 8px;
`;

const BundleTotal = styled.span`
  font-family:
    Georgia,
    "Times New Roman",
    serif;

  color: #222;

  font-size: 17px;
  font-weight: 400;

  white-space: nowrap;

  @media (max-width: 550px) {
    font-size: 14px;
  }
`;

/* ============================================================
   REMOVE OFFER
============================================================ */

const BundleActions = styled.div`
  display: flex;

  justify-content: flex-end;

  padding-top: 10px;
`;

const RemoveOffer = styled.button`
  padding: 5px 0;

  border: none;

  background: transparent;

  color: #777;

  font-size: 11px;

  text-decoration: underline;
  text-underline-offset: 3px;

  cursor: pointer;

  transition: color 0.2s ease;

  &:hover {
    color: #222;
  }

  &:focus-visible {
    outline: 2px solid #9b815f;
    outline-offset: 3px;
  }
`;

/* ============================================================
   SUBTOTAL
============================================================ */

const SubtotalWrapper = styled.aside`
  width: 100%;
  min-width: 0;

  position: sticky;

  top: 25px;

  @media (max-width: 900px) {
    position: static;
  }
`;

/* ============================================================
   EMPTY CART
============================================================ */

const EmptyWrapper = styled.div`
  width: min(900px, calc(100% - 40px));

  margin: 0 auto;

  background: #fff;

  border: 1px solid #ebe7e1;

  padding: 50px 30px;

  box-sizing: border-box;

  @media (max-width: 700px) {
    width: calc(100% - 32px);

    padding: 42px 24px;
  }

  @media (max-width: 500px) {
    width: calc(100% - 24px);

    padding: 35px 18px;
  }

  @media (max-width: 360px) {
    width: calc(100% - 18px);

    padding: 30px 14px;
  }
`;
