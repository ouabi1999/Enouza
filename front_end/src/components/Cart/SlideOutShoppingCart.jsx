import React, { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import styled from "styled-components";

import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ClickAwayListener from "@mui/material/ClickAwayListener";

import {
  removeFromCart,
  addQuantity,
  subtractQuantity,
} from "../../features/cartSlice";

import EmptyCart from "./EmptyCart";
import CurrencyPrice from "../../../common/CurrencyPrice";
import ProductSubtotalSlideOut from "./ProductSubtotalSlideOut";

import { trackViewCart } from "../../utilis/analytics";

import {
  groupCartItems,
  canIncreaseCartItems,
} from "../../utilis/cartUtils";

function SlideOutShoppingCart({ isOpen, onClose }) {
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

  /* ================= ANALYTICS ================= */

  useEffect(() => {
    if (!isOpen || !cartItems?.length) return;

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
  }, [isOpen, cartItems, selectedCurrency]);

  /* ================= ESCAPE ================= */

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen, onClose]);

  /* ================= QUANTITY CONTROLS ================= */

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
            ? t("bundle.decreaseQuantity", {
                defaultValue:
                  "Decrease bundle quantity",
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
            ? t("bundle.increaseQuantity", {
                defaultValue:
                  "Increase bundle quantity",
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

  const renderProduct = (item, isBundle = false) => {
    const index = item.cartIndex;

    const productName =
      item?.name?.[i18n.language] ||
      item?.name?.[i18n.language?.split("-")[0]] ||
      item?.name?.en ||
      "";

    const attributes =
      item?.selectedSku?.attributes || {};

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
      item?.selectedSku?.image ||
      item?.selectedSku?.images?.[0] ||
      "";

    const quantity = Number(item.quantity || 0);

    const price = Number(item.price || 0);

    const originalPrice = Number(
      item.originalPrice ?? item.price ?? 0
    );

    const hasDiscount =
      isBundle && originalPrice > price;

    const discountPercentage = hasDiscount
      ? Math.round(
          ((originalPrice - price) /
            originalPrice) *
            100
        )
      : 0;

    const canIncrease = !isBundle
      ? canIncreaseCartItems(cartItems, [item])
      : false;

    return (
      <ProductContainer
        key={
          item.bundleId
            ? `${item.bundleId}-${item.bundlePosition ?? index}`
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
                      defaultValue: "Remove product",
                    }
                  )}
                  onClick={() =>
                    dispatch(removeFromCart(index))
                  }
                >
                  <DeleteOutlineIcon />
                </DeleteButton>
              )}
            </ProductTop>

            {/* VARIANT */}

            {(variant || item?.size) && (
              <ProductVariant>
                {variant || item.size}
              </ProductVariant>
            )}

            {/* DISCOUNT */}

            {hasDiscount && (
              <DiscountLabel>
                {t("bundle.extraDiscount", {
                  percentage: discountPercentage,

                  defaultValue:
                    `Extra ${discountPercentage}% off`,
                })}
              </DiscountLabel>
            )}
          </div>

          {/* PRODUCT BOTTOM */}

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

            {/* QUANTITY */}

            {isBundle ? (
              <BundleQuantity>
                {t("bundle.quantity", {
                  defaultValue: "Qty",
                })}
                : {quantity}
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

  /* ================= DRAWER VISIBILITY ================= */

  if (!isOpen) return null;

  return (
    <Overlay>
      <Backdrop />

      <ClickAwayListener
        mouseEvent="onMouseDown"
        onClickAway={onClose}
      >
        <Drawer dir={i18n.dir()}>

          {/* HEADER */}

          <DrawerHeader>
            <Title>
              {t("common.shopping_cart")}
            </Title>

            <CloseButton
              type="button"
              onClick={onClose}
              aria-label={t("common.closeCart", {
                defaultValue: "Close shopping cart",
              })}
            >
              ×
            </CloseButton>
          </DrawerHeader>

          {/* CONTENT */}

          <DrawerContent>
            {!cartItems?.length ? (
              <EmptyWrapper>
                <EmptyCart t={t} />
              </EmptyWrapper>
            ) : (
              <>
                <Products>
                  {groups.map((group) => {

                    /* NORMAL PRODUCT */

                    if (!group.isBundle) {
                      return renderProduct(
                        group.items[0],
                        false
                      );
                    }

                    /* BUNDLE GROUP */

                    const bundleIndex =
                      group.items[0].cartIndex;

                    return (
                      <BundleGroup key={group.id}>

                        {/* BUNDLE HEADER */}

                        <BundleHeader>
                          <BundleHeaderInfo>
                            <BundleTitle>
                              {t("bundle.bundleOffer", {
                                defaultValue:
                                  "Bundle offer",
                              })}
                            </BundleTitle>

                            <BundleItemCount>
                              {group.quantity}{" "}
                              {t("common.items")}
                            </BundleItemCount>
                          </BundleHeaderInfo>

                          <DeleteButton
                            type="button"
                            aria-label={t(
                              "bundle.removeBundle",
                              {
                                defaultValue:
                                  "Remove bundle",
                              }
                            )}
                            onClick={() =>
                              dispatch(
                                removeFromCart(
                                  bundleIndex
                                )
                              )
                            }
                          >
                            <DeleteOutlineIcon />
                          </DeleteButton>
                        </BundleHeader>

                        {/* BUNDLE PRODUCTS */}

                        <BundleProducts>
                          {group.items.map((item) =>
                            renderProduct(item, true)
                          )}
                        </BundleProducts>

                        {/* BUNDLE FOOTER */}

                        <BundleFooter>

                          {/* BUNDLE QUANTITY */}

                          <BundleQuantityRow>
                            <BundleQuantityInfo>
                              <BundleQuantityLabel>
                                {t(
                                  "bundle.bundleQuantity",
                                  {
                                    defaultValue:
                                      "Bundle quantity",
                                  }
                                )}
                              </BundleQuantityLabel>

                              <BundleQuantityDescription>
                                {t(
                                  "bundle.itemsPerBundle",
                                  {
                                    count:
                                      group.itemsPerBundle,

                                    defaultValue:
                                      `${group.itemsPerBundle} items per bundle`,
                                  }
                                )}
                              </BundleQuantityDescription>
                            </BundleQuantityInfo>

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
                          </BundleQuantityRow>

                          {/* STOCK LIMIT */}

                          {!group.canIncrease && (
                            <StockMessage>
                              {t("bundle.stockLimit", {
                                defaultValue:
                                  "Maximum available quantity reached.",
                              })}
                            </StockMessage>
                          )}

                          <BundleDivider />

                          {/* BUNDLE SAVINGS */}

                          {group.savings > 0 && (
                            <BundleSavings>
                              <span>
                                {t(
                                  "bundle.bundleSavings",
                                  {
                                    defaultValue:
                                      "Bundle savings",
                                  }
                                )}
                              </span>

                              <CurrencyPrice
                                price={group.savings}
                              />
                            </BundleSavings>
                          )}

                          {/* BUNDLE TOTAL */}

                          <BundleTotal>
                            <span>
                              {t("bundle.bundleTotal", {
                                defaultValue:
                                  "Bundle total",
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
                </Products>

                {/* SUBTOTAL */}

                <SubtotalWrapper>
                  <ProductSubtotalSlideOut
                    cartItems={cartItems}
                    t={t}
                  />
                </SubtotalWrapper>
              </>
            )}
          </DrawerContent>
        </Drawer>
      </ClickAwayListener>
    </Overlay>
  );
}

export default SlideOutShoppingCart;


/* ============================================================
   OVERLAY
============================================================ */

const Overlay = styled.div`
  position: fixed;

  top: 0;
  right: 0;
  bottom: 0;
  left: 0;

  z-index: 9999;

  pointer-events: none;
`;


/* ============================================================
   BACKDROP
============================================================ */

const Backdrop = styled.div`
  position: fixed;

  inset: 0;

  background: rgba(0, 0, 0, 0.35);

  animation: fadeIn 0.25s ease;

  pointer-events: auto;

  @keyframes fadeIn {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }
`;


/* ============================================================
   DRAWER
============================================================ */

const Drawer = styled.aside`
  position: fixed;

  top: 0;
  right: 0;

  width: min(560px, 100vw);
  height: 100dvh;

  display: flex;
  flex-direction: column;

  background: #faf9f7;

  box-shadow: -10px 0 30px rgba(0, 0, 0, 0.12);

  pointer-events: auto;

  animation: slideIn 0.3s
    cubic-bezier(0.22, 1, 0.36, 1);

  @keyframes slideIn {
    from {
      transform: translateX(100%);
    }

    to {
      transform: translateX(0);
    }
  }

  @media (max-width: 600px) {
    top: 35px;
    right: 50%;

    transform: translateX(50%);

    height: 90dvh;
    width: min(360px, 100vw);

    animation: mobileSlideIn 0.3s
      cubic-bezier(0.22, 1, 0.36, 1);

    @keyframes mobileSlideIn {
      from {
        opacity: 0;
        transform: translate(50%, 15px);
      }

      to {
        opacity: 1;
        transform: translate(50%, 0);
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;


/* ============================================================
   HEADER
============================================================ */

const DrawerHeader = styled.header`
  flex: 0 0 auto;

  display: flex;
  align-items: center;
  justify-content: space-between;

  min-height: 70px;

  padding: 0 24px;

  background: #fff;

  border-bottom: 1px solid #ebe7e1;

  box-sizing: border-box;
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

  font-size: 22px;
  font-weight: 400;

  color: #181818;
`;


/* ============================================================
   CLOSE
============================================================ */

const CloseButton = styled.button`
  width: 36px;
  height: 36px;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 0;

  border: none;

  background: transparent;

  font-size: 28px;
  font-weight: 300;

  line-height: 1;

  color: #555;

  cursor: pointer;

  transition:
    color 0.2s ease,
    transform 0.2s ease;

  &:hover {
    color: #111;
    transform: rotate(90deg);
  }
`;


/* ============================================================
   CONTENT
============================================================ */

const DrawerContent = styled.div`
  flex: 1 1 auto;

  min-height: 0;

  display: flex;
  flex-direction: column;

  box-sizing: border-box;
`;


/* ============================================================
   PRODUCTS
============================================================ */

const Products = styled.div`
  width: 100%;

  flex: 1 1 auto;

  min-height: 0;

  background: #fff;

  box-sizing: border-box;

  overflow-y: auto;
  overflow-x: hidden;

  overscroll-behavior: contain;
`;


/* ============================================================
   PRODUCT
============================================================ */

const ProductContainer = styled.article`
  width: 100%;

  display: flex;
  align-items: stretch;

  gap: 15px;
  padding: 18px;

  box-sizing: border-box;

  border-bottom: 1px solid #ebe7e1;

  @media (max-width: 400px) {
    gap: 12px;
    padding: 14px;
  }
`;


/* ============================================================
   PRODUCT IMAGE
============================================================ */

const ProductImage = styled.div`
  flex: 0 0 82px;

  width: 82px;
  height: 100px;

  overflow: hidden;

  background: #f3f1ed;

  box-sizing: border-box;

  img {
    display: block;

    width: 100%;
    height: 100%;

    object-fit: cover;
  }
`;


/* ============================================================
   PRODUCT INFO
============================================================ */

const ProductInfo = styled.div`
  flex: 1 1 auto;

  min-width: 0;
  min-height: 100px;

  display: flex;
  flex-direction: column;

  justify-content: space-between;
`;


/* ============================================================
   PRODUCT TOP
============================================================ */

const ProductTop = styled.div`
  width: 100%;

  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  gap: 8px;

  min-width: 0;
`;


/* ============================================================
   PRODUCT NAME
============================================================ */

const ProductName = styled.h3`
  flex: 1 1 auto;

  min-width: 0;

  margin: 0;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 15px;
  font-weight: 400;

  line-height: 1.4;

  color: #222;

  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (max-width: 400px) {
    font-size: 14px;
  }
`;


/* ============================================================
   DELETE
============================================================ */

const DeleteButton = styled.button`
  width: 28px;
  height: 28px;

  flex: 0 0 28px;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 0;

  border: none;

  background: transparent;

  color: #969088;

  cursor: pointer;

  transition:
    color 0.2s ease,
    transform 0.2s ease;

  svg {
    font-size: 20px;
  }

  &:hover {
    color: #181818;
    transform: scale(1.05);
  }
`;


/* ============================================================
   VARIANT
============================================================ */

const ProductVariant = styled.div`
  margin-top: 4px;

  font-size: 12px;
  line-height: 1.4;

  color: #888;

  overflow-wrap: anywhere;

  @media (max-width: 400px) {
    font-size: 11px;
  }
`;


/* ============================================================
   PRODUCT BOTTOM
============================================================ */

const ProductBottom = styled.div`
  width: 100%;

  display: flex;
  align-items: center;
  justify-content: space-between;

  flex-wrap: wrap;

  gap: 10px;

  margin-top: 8px;

  min-width: 0;
`;


/* ============================================================
   PRICE
============================================================ */

const PriceWrapper = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;

  gap: 6px;

  min-width: 0;
`;

const Price = styled.div`
  font-size: 14px;

  color: #222;

  white-space: nowrap;
`;

const OriginalPrice = styled.span`
  font-size: 11px;

  color: #999;

  text-decoration: line-through;
  white-space: nowrap;
`;

const DiscountLabel = styled.div`
  display: inline-flex;

  margin-top: 6px;

  padding: 4px 7px;

  background: #f1e9dd;

  color: #795e3e;

  font-size: 10px;
  font-weight: 500;

  line-height: 1.4;
`;


/* ============================================================
   QUANTITY
============================================================ */

const Quantity = styled.div`
  flex: 0 0 auto;

  display: flex;
  align-items: center;

  border: 1px solid #dedad4;

  background: #fff;
`;


/* ============================================================
   QUANTITY BUTTON
============================================================ */

const QuantityButton = styled.button`
  width: 28px;
  height: 28px;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 0;

  border: none;

  background: transparent;

  color: #222;

  font-size: 17px;
  line-height: 1;

  cursor: pointer;

  transition: background 0.2s ease;

  -webkit-tap-highlight-color: transparent;

  &:hover:not(:disabled) {
    background: #f4f2ef;
  }

  &:active:not(:disabled) {
    background: #ebe7e1;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;


/* ============================================================
   QUANTITY VALUE
============================================================ */

const QuantityValue = styled.span`
  min-width: 28px;

  text-align: center;

  font-size: 13px;

  color: #222;
`;


/* ============================================================
   BUNDLE GROUP
============================================================ */

const BundleGroup = styled.div`
  min-width: 0;

  margin: 12px;

  border: 1px solid #ded3c3;

  background: #fff;

  box-sizing: border-box;

  @media (max-width: 400px) {
    margin: 8px;
  }
`;


/* ============================================================
   BUNDLE HEADER
============================================================ */

const BundleHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 10px;

  padding: 10px 14px;

  background: #f5f0e8;

  border-bottom: 1px solid #ded3c3;

  @media (max-width: 400px) {
    padding: 8px 10px;
  }
`;

const BundleHeaderInfo = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;

  gap: 8px;

  min-width: 0;
`;

const BundleTitle = styled.span`
  color: #795e3e;

  font-size: 11px;
  font-weight: 600;

  text-transform: uppercase;
  letter-spacing: 0.6px;
`;

const BundleItemCount = styled.span`
  color: #958779;

  font-size: 11px;
`;


/* ============================================================
   BUNDLE PRODUCTS
============================================================ */

const BundleProducts = styled.div`
  width: 100%;

  min-width: 0;

  ${ProductContainer}:last-child {
    border-bottom: none;
  }
`;

const BundleQuantity = styled.span`
  flex: 0 0 auto;

  padding: 5px 8px;

  background: #f7f4ef;

  color: #795e3e;

  font-size: 11px;

  white-space: nowrap;

  @media (max-width: 400px) {
    font-size: 10px;
    padding: 4px 6px;
  }
`;


/* ============================================================
   BUNDLE FOOTER
============================================================ */

const BundleFooter = styled.div`
  display: flex;
  flex-direction: column;

  gap: 8px;

  padding: 12px 14px;

  background: #faf8f4;

  border-top: 1px solid #ded3c3;

  @media (max-width: 400px) {
    padding: 10px;
  }
`;


/* ============================================================
   BUNDLE QUANTITY CONTROLS
============================================================ */

const BundleQuantityRow = styled.div`
  width: 100%;

  display: flex;
  align-items: center;
  justify-content: space-between;

  flex-wrap: wrap;

  gap: 10px;
`;

const BundleQuantityInfo = styled.div`
  flex: 1 1 auto;

  min-width: 0;

  display: flex;
  flex-direction: column;

  gap: 4px;
`;

const BundleQuantityLabel = styled.span`
  color: #292929;

  font-size: 12px;
  font-weight: 500;

  line-height: 1.4;

  @media (max-width: 400px) {
    font-size: 11px;
  }
`;

const BundleQuantityDescription = styled.span`
  color: #958779;

  font-size: 11px;

  line-height: 1.4;

  @media (max-width: 400px) {
    font-size: 10px;
  }
`;


/* ============================================================
   STOCK MESSAGE
============================================================ */

const StockMessage = styled.span`
  color: #9b815f;

  font-size: 11px;

  line-height: 1.5;

  @media (max-width: 400px) {
    font-size: 10px;
  }
`;


/* ============================================================
   BUNDLE DIVIDER
============================================================ */

const BundleDivider = styled.div`
  width: 100%;
  height: 1px;

  margin: 4px 0;

  background: #e7e0d6;
`;


/* ============================================================
   BUNDLE SAVINGS
============================================================ */

const BundleSavings = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 10px;

  color: #52734d;

  font-size: 12px;
`;


/* ============================================================
   BUNDLE TOTAL
============================================================ */

const BundleTotal = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 10px;

  color: #222;

  font-size: 14px;
  font-weight: 500;
`;


/* ============================================================
   SUBTOTAL
============================================================ */

const SubtotalWrapper = styled.div`
  flex: 0 0 auto;

  width: 100%;

  background: #faf9f7;

  border-top: 1px solid #ebe7e1;

  box-sizing: border-box;
`;


/* ============================================================
   EMPTY CART
============================================================ */

const EmptyWrapper = styled.div`
  flex: 1;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;

  padding: 30px;

  box-sizing: border-box;
`;