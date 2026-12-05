
import React, {
  useEffect,
  useMemo,
  useState,
  useId,
  useRef,
} from "react";

import styled from "styled-components";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import CurrencyPrice from "../../../../common/CurrencyPrice";

import {
  calculateBundle,
  getSkuImage,
  getSkuLabel,
} from "../../../utilis/bundleUtils";

import {
  canIncreaseCartItems,
} from "../../../utilis/cartUtils";

export default function ProductBundleOffer({
  productData,
  currentSku,
  add_bundle_to_cart,
  add_item_to_cart,
  shippingInfo,
  onSelectionChange,
}) {
  const { t, i18n } = useTranslation();

  const groupName = useId();

  const selectionCallbackRef = useRef(
    onSelectionChange
  );

  const cartItems = useSelector(
    (state) => state.cart.cartItems
  );

  /* =====================================================
     AVAILABLE VARIANTS
  ===================================================== */

  const variants = useMemo(() => {
    if (!Array.isArray(productData?.skuInfo)) {
      return [];
    }

    return productData.skuInfo.filter(
      (sku) =>
        sku?.sku_attr &&
        Number.isFinite(
          Number(sku.sellingPrice)
        ) &&
        Number(sku.sellingPrice) > 0
    );
  }, [productData?.skuInfo]);

  /* =====================================================
     CONFIGURED OFFERS
  ===================================================== */

  const offers = useMemo(() => {
    const configuredOffers =
      productData?.bundle_offers?.enabled &&
      Array.isArray(
        productData.bundle_offers.offers
      )
        ? productData.bundle_offers.offers
        : [];

    const validOffers = configuredOffers
      .filter(
        (offer) =>
          offer?.id != null &&
          String(offer.id) !== "single" &&
          Number.isInteger(
            Number(offer.quantity)
          ) &&
          Number(offer.quantity) >= 2 &&
          Number(offer.quantity) <= 20 &&
          Number.isFinite(
            Number(offer.discount_percentage)
          ) &&
          Number(offer.discount_percentage) > 0 &&
          Number(offer.discount_percentage) <= 100 &&
          [
            "all_items",
            "additional_items",
          ].includes(offer.discount_type)
      )
      .map((offer) => ({
        ...offer,

        id: String(offer.id),

        quantity: Number(offer.quantity),

        discount_percentage: Number(
          offer.discount_percentage
        ),
      }))
      .sort(
        (a, b) => a.quantity - b.quantity
      );

    return [
      {
        id: "single",

        quantity: 1,

        discount_percentage: 0,

        discount_type: "additional_items",
      },

      ...validOffers,
    ];
  }, [productData?.bundle_offers]);

  /* =====================================================
     LOCAL STATE
  ===================================================== */

  const [
    selectedOfferId,
    setSelectedOfferId,
  ] = useState("single");

  const [
    selectedSkuIds,
    setSelectedSkuIds,
  ] = useState({});

  const [error, setError] = useState("");

  /* =====================================================
     SELECTED OFFER
  ===================================================== */

  const selectedOffer =
    offers.find(
      (offer) => offer.id === selectedOfferId
    ) || offers[0];

  /* =====================================================
     MAIN PRODUCT VARIANT
  ===================================================== */

  const defaultSku = useMemo(() => {
    if (currentSku?.sku_attr) {
      return (
        variants.find(
          (sku) =>
            String(sku.sku_attr) ===
            String(currentSku.sku_attr)
        ) || null
      );
    }

    return (
      variants.find(
        (sku) =>
          Number(sku.available_stock) > 0
      ) ||
      variants[0] ||
      null
    );
  }, [variants, currentSku?.sku_attr]);

  /* =====================================================
     RESET WHEN PRODUCT CHANGES
  ===================================================== */

  useEffect(() => {
    setSelectedOfferId("single");

    setSelectedSkuIds({});

    setError("");
  }, [productData?.id]);

  /* =====================================================
     SYNCHRONIZE MAIN VARIANT
  ===================================================== */

  useEffect(() => {
    setSelectedSkuIds({});

    setError("");
  }, [currentSku?.sku_attr]);

  /* =====================================================
     CLEAR OLD ERROR WHEN CART CHANGES
  ===================================================== */

  useEffect(() => {
    setError("");
  }, [cartItems]);

  /* =====================================================
     KEEP CALLBACK REFERENCE UPDATED
  ===================================================== */

  useEffect(() => {
    selectionCallbackRef.current =
      onSelectionChange;
  }, [onSelectionChange]);

  /* =====================================================
     QUANTITY ALREADY IN CART
  ===================================================== */

  const cartQuantities = useMemo(() => {
    const quantities = new Map();

    cartItems.forEach((item) => {
      if (
        String(item.id) !==
        String(productData?.id)
      ) {
        return;
      }

      const skuKey = String(
        item.selectedSku?.sku_attr
      );

      quantities.set(
        skuKey,

        (quantities.get(skuKey) || 0) +
          Number(item.quantity || 0)
      );
    });

    return quantities;
  }, [cartItems, productData?.id]);

  /* =====================================================
     REMAINING STOCK
  ===================================================== */

  const getRemainingStock = (sku) => {
    if (!sku?.sku_attr) return 0;

    const stock = Number(
      sku.available_stock ?? 0
    );

    if (
      !Number.isFinite(stock) ||
      stock < 1
    ) {
      return 0;
    }

    const cartQuantity =
      cartQuantities.get(
        String(sku.sku_attr)
      ) || 0;

    return Math.max(
      0,
      stock - cartQuantity
    );
  };

  /* =====================================================
     BUILD OFFER SELECTIONS

     Never silently replace the customer's selected
     variant when available stock changes.
  ===================================================== */

  const offerSelections = useMemo(() => {
    const selections = {};

    offers.forEach((offer) => {
      if (!defaultSku) {
        selections[offer.id] = [];

        return;
      }

      /* Single offer follows the main variant */

      if (offer.id === "single") {
        selections[offer.id] = [defaultSku];

        return;
      }

      /* Each bundle has its own selected variants */

      const savedSelection =
        selectedSkuIds[offer.id] || [];

      selections[offer.id] = Array.from(
        { length: offer.quantity },

        (_, index) => {
          const selectedId =
            savedSelection[index];

          if (selectedId != null) {
            return (
              variants.find(
                (sku) =>
                  String(sku.sku_attr) ===
                  String(selectedId)
              ) || null
            );
          }

          return defaultSku;
        }
      );
    });

    return selections;
  }, [
    offers,
    variants,
    defaultSku,
    selectedSkuIds,
  ]);

  /* =====================================================
     SELECTED SKUS
  ===================================================== */

  const selectedSkus = useMemo(
    () =>
      offerSelections[
        selectedOffer.id
      ] || [],

    [
      offerSelections,
      selectedOffer.id,
    ]
  );

  /* =====================================================
     OFFER PRICING
  ===================================================== */

  const pricing = useMemo(
    () =>
      calculateBundle(
        selectedSkus.filter(Boolean),

        selectedOffer.discount_percentage,

        selectedOffer.discount_type
      ),

    [
      selectedSkus,
      selectedOffer.discount_percentage,
      selectedOffer.discount_type,
    ]
  );

  /* =====================================================
     VALIDATE OFFER STOCK
  ===================================================== */

  const validateOfferStock = (offer, skus) => {
    if (
      !productData?.id ||
      !Array.isArray(skus) ||
      skus.length !== Number(offer.quantity) ||
      skus.some((sku) => !sku)
    ) {
      return false;
    }

    const requestedItems = skus.map((sku) => ({
      id: productData.id,
      selectedSku: sku,
      quantity: 1,
    }));

    return canIncreaseCartItems(
      cartItems,
      requestedItems
    );
  };

  const isAvailable = validateOfferStock(
    selectedOffer,
    selectedSkus
  );

  /* =====================================================
     SELECT OFFER
  ===================================================== */

  const selectOffer = (offerId) => {
    setSelectedOfferId(String(offerId));

    setError("");
  };

  /* =====================================================
     SELECT INDIVIDUAL BUNDLE VARIANT
  ===================================================== */

  const selectSku = (
    offerId,
    index,
    skuId
  ) => {
    setSelectedSkuIds((previous) => {
      const next = [
        ...(previous[offerId] || []),
      ];

      next[index] = String(skuId);

      return {
        ...previous,

        [offerId]: next,
      };
    });

    setError("");
  };

  /* =====================================================
     CHECK VARIANT AVAILABILITY

     Count:
     - Normal products already in the cart
     - Bundle products already in the cart
     - Other selections in this offer
  ===================================================== */

  const canSelectVariant = (
    variant,
    offerSkus,
    currentIndex
  ) => {
    const remainingStock =
      getRemainingStock(variant);

    const otherSelectedQuantity =
      offerSkus.reduce(
        (total, sku, index) => {
          if (
            index !== currentIndex &&
            sku &&
            String(sku.sku_attr) ===
              String(variant.sku_attr)
          ) {
            return total + 1;
          }

          return total;
        },

        0
      );

    return (
      remainingStock >
      otherSelectedQuantity
    );
  };

  /* =====================================================
     TRANSLATION HELPERS
  ===================================================== */

  const getDiscountLabel = (discount) => {
    return [
      t("offersSection.extraDiscount", {
        defaultValue: "Extra",
        returnEmptyString: true,
      }),

      `${discount}%`,

      t("offersSection.off", {
        defaultValue: "off",
      }),
    ]
      .filter(Boolean)
      .join(" ");
  };

  const getItemsLabel = (quantity) => {
    return `${quantity} ${
      quantity === 1
        ? t("offersSection.items_one", {
            defaultValue: "Item",
          })
        : t("offersSection.items_other", {
            defaultValue: "Items",
          })
    }`;
  };

  const getDiscountDescription = (offer) => {
    const discount = `${offer.discount_percentage}%`;

    const description =
      offer.discount_type === "all_items"
        ? t("offersSection.allItemsDiscount", {
            defaultValue: "off all items",
          })
        : t("offersSection.additionalDiscount", {
            defaultValue: "off additional items",
          });

    return `${discount} ${description}`;
  };

  /* =====================================================
     ADD TO CART
  ===================================================== */

  const handleAddToCart = () => {
    setError("");

    if (
      !validateOfferStock(
        selectedOffer,
        selectedSkus
      )
    ) {
      setError(
        t("offersSection.insufficientStock", {
          defaultValue:
            "Not enough stock for the selected items.",
        })
      );

      return;
    }

    try {
      let result;

      /* ================= SINGLE PRODUCT ================= */

      if (selectedOffer.id === "single") {
        if (
          typeof add_item_to_cart !== "function"
        ) {
          throw new Error(
            "Single product handler is missing."
          );
        }

        /*
          Explicitly request ONE product.

          Do not inherit the previous quantity
          selected in ProductDetailsPage.
        */

        result = add_item_to_cart(
          selectedSkus[0],

          productData.id,

          shippingInfo,

          productData.name,

          1
        );
      } else {
        /* ================= BUNDLE OFFER ================= */

        if (
          typeof add_bundle_to_cart !== "function"
        ) {
          throw new Error(
            "Bundle handler is missing."
          );
        }

        result = add_bundle_to_cart(
          selectedSkus,

          selectedOffer.id
        );
      }

      /* Handle unsuccessful addition */

      if (result === false) {
        setError(
          t("offersSection.unableToAdd", {
            defaultValue:
              "Unable to add the selected items to your cart.",
          })
        );
      }
    } catch (error) {
      console.error(
        "Failed to add selected offer:",
        error
      );

      setError(
        t("offersSection.unableToAdd", {
          defaultValue:
            "Unable to add the selected items to your cart.",
        })
      );
    }
  };

  /* =====================================================
     SYNCHRONIZE FIXED PURCHASE BAR
  ===================================================== */

  useEffect(() => {
    selectionCallbackRef.current?.({
      quantity: Number(
        selectedOffer.quantity
      ),

      offerId: selectedOffer.id,

      selectedSkus:
        selectedSkus.filter(Boolean),

      totalPrice: pricing.totalPrice,

      comparePrice: pricing.compareTotal,

      savingsPercentage:
        pricing.savingsPercentage,

      available: isAvailable,
    });
  }, [
    selectedOffer.id,
    selectedOffer.quantity,
    selectedSkus,
    pricing.totalPrice,
    pricing.compareTotal,
    pricing.savingsPercentage,
    isAvailable,
  ]);

  /* =====================================================
     HIDE WHEN BUNDLES ARE NOT CONFIGURED
  ===================================================== */

  if (
    !defaultSku ||
    offers.length < 2
  ) {
    return null;
  }

  /* =====================================================
     MAIN RENDER
  ===================================================== */

  return (
    <Wrapper dir={i18n.dir()}>
      {/* ================= HEADING ================= */}

      <Heading>
        <Line />

        <HeadingText>
          {t("offersSection.chooseOffer", {
            defaultValue:
              "Exclusive Holiday Offer",
          })}
        </HeadingText>

        <Line />
      </Heading>

      {/* ================= OFFER CARDS ================= */}

      <Offers
        role="radiogroup"
        aria-label={t(
          "offersSection.chooseOffer",
          {
            defaultValue:
              "Exclusive Holiday Offer",
          }
        )}
      >
        {offers.map((offer) => {
          const active =
            selectedOffer.id === offer.id;

          const offerSkus =
            offerSelections[offer.id] || [];

          const offerPricing = calculateBundle(
            offerSkus.filter(Boolean),

            offer.discount_percentage,

            offer.discount_type
          );

          const quantity = Number(
            offer.quantity
          );

          const completeSelection =
            offerSkus.length === quantity &&
            offerSkus.every(Boolean);

          return (
            <OfferCard
              key={offer.id}
              $active={active}
            >
              {/* ================= OFFER BADGE ================= */}

              {quantity > 1 && (
                <OfferBadge>
                  {getDiscountLabel(
                    offer.discount_percentage
                  )}
                </OfferBadge>
              )}

              {/* ================= OFFER HEADER ================= */}

              <OfferHeader>
                <RadioInput
                  type="radio"
                  name={groupName}
                  value={offer.id}
                  checked={active}
                  onChange={() =>
                    selectOffer(offer.id)
                  }
                />

                <OfferDetails>
                  <OfferTitle>
                    {getItemsLabel(quantity)}
                  </OfferTitle>

                  {/* DISCOUNT DESCRIPTION */}

                  {quantity > 1 && (
                    <OfferDescription>
                      {getDiscountDescription(offer)}
                    </OfferDescription>
                  )}

                  {/* SAVINGS */}

                  {completeSelection &&
                    offerPricing.totalSavings >
                      0 && (
                      <Savings>
                        {t("productInfo.save", {
                          defaultValue: "Save",
                        })}{" "}

                        <CurrencyPrice
                          price={
                            offerPricing.totalSavings
                          }
                        />
                      </Savings>
                    )}
                </OfferDetails>

                {/* ================= PRICING ================= */}

                {completeSelection && (
                  <Prices>
                    <SellingPrice>
                      <CurrencyPrice
                        price={
                          offerPricing.totalPrice
                        }
                      />
                    </SellingPrice>

                    {offerPricing.compareTotal >
                      offerPricing.totalPrice && (
                      <ComparePrice>
                        <CurrencyPrice
                          price={
                            offerPricing.compareTotal
                          }
                        />
                      </ComparePrice>
                    )}

                    {offerPricing.savingsPercentage >
                      0 && (
                      <Percentage>
                        -
                        {
                          offerPricing.savingsPercentage
                        }
                        %
                      </Percentage>
                    )}
                  </Prices>
                )}
              </OfferHeader>

              {/* ================= VARIANT SELECTION ================= */}

              {active && quantity > 1 && (
                <VariantList>
                  {offerSkus.map(
                    (sku, index) => {
                      const image = sku
                        ? getSkuImage(sku)
                        : "";

                      const selectedVariantId =
                        sku
                          ? String(sku.sku_attr)
                          : "";

                      return (
                        <VariantRow key={index}>
                          {/* THUMBNAIL */}

                          <Thumbnail>
                            {image && (
                              <img
                                src={image}
                                alt={
                                  getSkuLabel(sku) ||
                                  "Product variant"
                                }
                                loading="lazy"
                              />
                            )}
                          </Thumbnail>

                          {/* VARIANT DROPDOWN */}

                          <VariantContent>
                            <VariantLabel
                              htmlFor={`${groupName}-${offer.id}-${index}`}
                            >
                              {t(
                                "offersSection.itemNumber",
                                {
                                  defaultValue: "Item",
                                }
                              )}{" "}
                              {index + 1}
                            </VariantLabel>

                            <VariantSelect
                              id={`${groupName}-${offer.id}-${index}`}
                              value={
                                selectedVariantId
                              }
                              onChange={(event) =>
                                selectSku(
                                  offer.id,

                                  index,

                                  event.target.value
                                )
                              }
                            >
                              {!sku && (
                                <option
                                  value=""
                                  disabled
                                >
                                  {t(
                                    "offersSection.selectVariant",
                                    {
                                      defaultValue:
                                        "Select variant",
                                    }
                                  )}
                                </option>
                              )}

                              {variants.map(
                                (variant) => {
                                  const variantId =
                                    String(
                                      variant.sku_attr
                                    );

                                  const available =
                                    canSelectVariant(
                                      variant,

                                      offerSkus,

                                      index
                                    );

                                  const isCurrent =
                                    variantId ===
                                    selectedVariantId;

                                  return (
                                    <option
                                      key={variantId}
                                      value={variantId}
                                      disabled={
                                        !available &&
                                        !isCurrent
                                      }
                                    >
                                      {getSkuLabel(
                                        variant
                                      ) ||
                                        variantId}

                                      {!available
                                        ? ` — ${t(
                                            "offersSection.unavailable",
                                            {
                                              defaultValue:
                                                "Unavailable",
                                            }
                                          )}`
                                        : ""}
                                    </option>
                                  );
                                }
                              )}
                            </VariantSelect>
                          </VariantContent>
                        </VariantRow>
                      );
                    }
                  )}
                </VariantList>
              )}
            </OfferCard>
          );
        })}
      </Offers>

      {/* ================= EXTRA BUNDLE SAVINGS ================= */}

      {isAvailable &&
        pricing.extraSavings > 0 && (
          <ExtraSavings>
            <span>
              {t("offersSection.extraSavings", {
                defaultValue:
                  "Extra Savings:",
              })}
            </span>

            <strong>
              <CurrencyPrice
                price={pricing.extraSavings}
              />
            </strong>
          </ExtraSavings>
        )}

      {/* ================= STOCK AND ERROR MESSAGES ================= */}

      {(!isAvailable || error) && (
        <ErrorMessage
          role="status"
          aria-live="polite"
        >
          {error ||
            t("offersSection.insufficientStock", {
              defaultValue:
                "Not enough stock for the selected items.",
            })}
        </ErrorMessage>
      )}

      {/* ================= ADD TO CART ================= */}

      <AddButton
        type="button"
        disabled={!isAvailable}
        onClick={handleAddToCart}
      >
        {!isAvailable
          ? t("offersSection.unavailable", {
              defaultValue: "Unavailable",
            })
          : selectedOffer.id === "single"
            ? t("common.addToCart")
            : t("offersSection.addItemsToCart", {
                defaultValue: "Add to Cart",
              })}
      </AddButton>
    </Wrapper>
  );
}

/* =========================================================
   WRAPPER
========================================================= */

const Wrapper = styled.div`
  width: 100%;

  display: flex;
  flex-direction: column;

  gap: 14px;

  min-width: 0;

  box-sizing: border-box;

  padding: 20px 0;
`;

/* =========================================================
   HEADING
========================================================= */

const Heading = styled.div`
  display: flex;
  align-items: center;

  gap: 14px;

  margin: 6px 0;
`;

const Line = styled.div`
  flex: 1;

  height: 1px;

  background: #e2ddd5;
`;

const HeadingText = styled.span`
  font-size: 12px;
  font-weight: 600;

  letter-spacing: 1px;

  text-transform: uppercase;

  color: #333;

  text-align: center;
`;

/* =========================================================
   OFFER CARDS
========================================================= */

const Offers = styled.div`
  display: flex;
  flex-direction: column;

  gap: 12px;
`;

const OfferCard = styled.div`
  position: relative;

  min-width: 0;

  border: 1px solid
    ${({ $active }) =>
      $active
        ? "#9b815f"
        : "#dedad4"};

  box-shadow: ${({ $active }) =>
    $active
      ? "inset 0 0 0 1px #9b815f"
      : "none"};

  background: ${({ $active }) =>
    $active
      ? "#faf8f4"
      : "#fff"};

  border-radius: 5px;

  transition:
    background 0.2s ease,
    border-color 0.2s ease;

  box-sizing: border-box;
`;

/* =========================================================
   OFFER BADGE
========================================================= */

const OfferBadge = styled.div`
  width: fit-content;

  max-width: 100%;

  margin-inline-start: auto;

  padding: 5px 10px;

  background: #9b815f;

  color: #fff;

  font-size: 10px;
  font-weight: 600;

  letter-spacing: 0.4px;

  text-transform: uppercase;

  box-sizing: border-box;
`;

/* =========================================================
   OFFER HEADER
========================================================= */

const OfferHeader = styled.label`
  width: 100%;

  display: flex;
  align-items: center;

  gap: 12px;

  padding: 16px;

  cursor: pointer;

  box-sizing: border-box;

  @media (max-width: 480px) {
    padding: 13px 10px;

    gap: 9px;
  }
`;

const RadioInput = styled.input`
  width: 18px;
  height: 18px;

  margin: 0;

  flex-shrink: 0;

  accent-color: #9b815f;

  cursor: pointer;

  &:focus-visible {
    outline: 2px solid #9b815f;

    outline-offset: 3px;
  }
`;

/* =========================================================
   OFFER DETAILS
========================================================= */

const OfferDetails = styled.div`
  flex: 1;

  min-width: 0;

  display: flex;
  flex-direction: column;

  gap: 5px;

  overflow-wrap: anywhere;
`;

const OfferTitle = styled.strong`
  color: #222;

  font-size: 15px;
  font-weight: 600;

  line-height: 1.4;
`;

const OfferDescription = styled.span`
  color: #795e3e;

  font-size: 11px;

  line-height: 1.5;
`;

const Savings = styled.span`
  color: #777;

  font-size: 11px;

  line-height: 1.4;

  text-transform: capitalize;
`;

/* =========================================================
   PRICES
========================================================= */

const Prices = styled.div`
  display: flex;
  flex-direction: column;

  align-items: flex-end;

  flex-shrink: 0;

  gap: 4px;
`;

const SellingPrice = styled.strong`
  font-size: 17px;
  font-weight: 600;

  color: #222;

  white-space: nowrap;

  @media (max-width: 480px) {
    font-size: 15px;
  }
`;

const ComparePrice = styled.span`
  color: #999;

  font-size: 12px;

  text-decoration: line-through;

  white-space: nowrap;
`;

const Percentage = styled.span`
  padding: 3px 6px;

  background: #eee5d8;

  color: #795e3e;

  font-size: 10px;
  font-weight: 600;

  white-space: nowrap;
`;

/* =========================================================
   VARIANT LIST
========================================================= */

const VariantList = styled.div`
  display: flex;
  flex-direction: column;

  gap: 12px;

  margin: 0 16px;

  padding: 16px 0;

  border-top: 1px solid #e6e0d7;
`;

const VariantRow = styled.div`
  display: flex;
  align-items: center;

  gap: 12px;

  min-width: 0;
`;

/* =========================================================
   VARIANT THUMBNAIL
========================================================= */

const Thumbnail = styled.div`
  width: 54px;
  height: 54px;

  flex-shrink: 0;

  overflow: hidden;

  border: 1px solid #e3ded6;

  background: #f0ede7;

  border-radius: 3px;

  img {
    display: block;

    width: 100%;
    height: 100%;

    object-fit: cover;
  }
`;

/* =========================================================
   VARIANT CONTENT
========================================================= */

const VariantContent = styled.div`
  display: flex;
  flex-direction: column;

  gap: 6px;

  flex: 1;

  min-width: 0;
`;

const VariantLabel = styled.label`
  font-size: 11px;

  color: #777;
`;

const VariantSelect = styled.select`
  width: 100%;

  min-width: 0;

  height: 40px;

  padding: 0 10px;

  background: #fff;

  border: 1px solid #ded9d1;

  border-radius: 3px;

  color: #333;

  font: inherit;

  font-size: 12px;

  cursor: pointer;

  box-sizing: border-box;

  text-overflow: ellipsis;

  &:focus {
    outline: none;

    border-color: #9b815f;
  }

  &:focus-visible {
    outline: 1px solid #9b815f;
  }

  option:disabled {
    color: #aaa;
  }
`;

/* =========================================================
   EXTRA SAVINGS
========================================================= */

const ExtraSavings = styled.div`
  display: flex;

  justify-content: space-between;

  align-items: center;

  flex-wrap: wrap;

  gap: 8px;

  padding: 12px;

  background: #f6f2eb;

  color: #0f7843;

  font-size: 13px;

  line-height: 1.5;

  strong {
    white-space: nowrap;
  }
`;

/* =========================================================
   ERROR MESSAGE
========================================================= */

const ErrorMessage = styled.span`
  color: #b33a30;

  font-size: 12px;

  line-height: 1.5;

  overflow-wrap: anywhere;
`;

/* =========================================================
   ADD TO CART BUTTON
========================================================= */

const AddButton = styled.button`
  width: 100%;

  min-height: 52px;

  padding: 12px 20px;

  background: #111;

  color: #fff;

  border: 1px solid #111;

  font: inherit;

  font-size: 13px;
  font-weight: 500;

  letter-spacing: 0.5px;

  text-transform: uppercase;

  cursor: pointer;

  box-sizing: border-box;

  transition:
    background 0.2s ease,
    border-color 0.2s ease;

  &:hover:not(:disabled) {
    background: #333;
  }

  &:disabled {
    background: #999;

    border-color: #999;

    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid #9b815f;

    outline-offset: 3px;
  }
`;
