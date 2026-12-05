
import React, { useId } from "react";
import styled from "styled-components";

/* =========================================================
   HELPERS
========================================================= */

const createId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `bundle_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

const num = (value) => {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : 0;
};

const roundPrice = (value) =>
  Math.round(
    (num(value) + Number.EPSILON) * 100
  ) / 100;

const clamp = (value, min, max) =>
  Math.min(max, Math.max(min, num(value)));

const formatPrice = (value) =>
  num(value).toFixed(2);

const getVariantLabel = (sku) =>
  Object.values(sku?.attributes || {})
    .map(
      (attribute) =>
        attribute?.definitionName ||
        attribute?.value
    )
    .filter(Boolean)
    .join(" / ") ||
  sku?.sku_attr ||
  "Default variant";

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function BundleOfferManager({
  formData,
  setFormData,
}) {
  const sectionId = useId();

  const config = formData?.bundle_offers || {};

  const enabled = config.enabled === true;

  const offers = Array.isArray(config.offers)
    ? config.offers
    : [];

  const variants = Array.isArray(formData?.skuInfo)
    ? formData.skuInfo.filter(
        (sku) => num(sku?.sellingPrice) > 0
      )
    : [];

  /* =====================================================
     UPDATE CONFIGURATION
  ===================================================== */

  const updateConfig = (updater) => {
    setFormData((previous) => {
      const current =
        previous?.bundle_offers || {};

      const normalized = {
        ...current,

        enabled: current.enabled === true,

        offers: Array.isArray(current.offers)
          ? current.offers
          : [],
      };

      return {
        ...previous,

        bundle_offers: updater(normalized),
      };
    });
  };

  /* =====================================================
     ENABLE / DISABLE OFFERS
  ===================================================== */

  const toggleEnabled = () => {
    updateConfig((current) => ({
      ...current,

      enabled: !current.enabled,
    }));
  };

  /* =====================================================
     ADD OFFER
  ===================================================== */

  const addOffer = () => {
    updateConfig((current) => {
      const usedQuantities = new Set(
        current.offers.map(
          (offer) => Number(offer.quantity)
        )
      );

      let nextQuantity = 2;

      while (
        usedQuantities.has(nextQuantity) &&
        nextQuantity <= 20
      ) {
        nextQuantity += 1;
      }

      if (nextQuantity > 20) {
        return current;
      }

      return {
        ...current,

        enabled: true,

        offers: [
          ...current.offers,

          {
            id: createId(),

            quantity: nextQuantity,

            discount_percentage: 20,

            discount_type: "additional_items",
          },
        ],
      };
    });
  };

  /* =====================================================
     UPDATE OFFER
  ===================================================== */

  const updateOffer = (offerId, changes) => {
    updateConfig((current) => ({
      ...current,

      offers: current.offers.map((offer) =>
        String(offer.id) === String(offerId)
          ? {
              ...offer,
              ...changes,
            }
          : offer
      ),
    }));
  };

  /* =====================================================
     REMOVE OFFER
  ===================================================== */

  const removeOffer = (offerId) => {
    updateConfig((current) => ({
      ...current,

      offers: current.offers.filter(
        (offer) =>
          String(offer.id) !== String(offerId)
      ),
    }));
  };

  /* =====================================================
     CALCULATE OFFER PREVIEW

     Extra discounts are calculated from sellingPrice,
     not comparePrice.

     This matches the storefront bundle calculation.
  ===================================================== */

  const calculatePreview = (sku, offer) => {
    const quantity = clamp(
      offer.quantity,
      2,
      20
    );

    const discount = clamp(
      offer.discount_percentage,
      10,
      90
    );

    const sellingPrice = roundPrice(
      sku.sellingPrice
    );

    const comparePrice = Math.max(
      sellingPrice,
      roundPrice(sku.comparePrice)
    );

    const cost = roundPrice(sku.cost);

    const discountedUnitPrice = roundPrice(
      sellingPrice * (1 - discount / 100)
    );

    const discountedQuantity =
      offer.discount_type === "all_items"
        ? quantity
        : quantity - 1;

    const regularQuantity =
      quantity - discountedQuantity;

    const originalTotal = roundPrice(
      sellingPrice * quantity
    );

    const compareTotal = roundPrice(
      comparePrice * quantity
    );

    const bundleTotal = roundPrice(
      sellingPrice * regularQuantity +
        discountedUnitPrice *
          discountedQuantity
    );

    const extraSavings = roundPrice(
      originalTotal - bundleTotal
    );

    const totalSavings = roundPrice(
      compareTotal - bundleTotal
    );

    const totalDiscount =
      compareTotal > 0
        ? Math.round(
            (totalSavings / compareTotal) *
              100
          )
        : 0;

    const totalCost = roundPrice(
      cost * quantity
    );

    const profit = roundPrice(
      bundleTotal - totalCost
    );

    const margin =
      bundleTotal > 0
        ? roundPrice(
            (profit / bundleTotal) * 100
          )
        : 0;

    return {
      quantity,
      sellingPrice,
      comparePrice,
      discountedUnitPrice,
      originalTotal,
      compareTotal,
      bundleTotal,
      extraSavings,
      totalSavings,
      totalDiscount,
      totalCost,
      profit,
      margin,
    };
  };

  /* =====================================================
     RENDER OFFER
  ===================================================== */

  const renderOffer = (offer, index) => {
    const quantity = clamp(
      offer.quantity,
      2,
      20
    );

    const discount = clamp(
      offer.discount_percentage,
      10,
      90
    );

    const discountType =
      offer.discount_type === "all_items"
        ? "all_items"
        : "additional_items";

    const previews = variants.map((sku) => ({
      sku,

      ...calculatePreview(sku, {
        ...offer,
        quantity,
        discount_percentage: discount,
        discount_type: discountType,
      }),
    }));

    const hasLoss = previews.some(
      (preview) =>
        num(preview.sku.cost) > 0 &&
        preview.profit < 0
    );

    const hasMissingCost = previews.some(
      (preview) => num(preview.sku.cost) <= 0
    );

    const duplicateQuantity = offers.some(
      (other) =>
        String(other.id) !==
          String(offer.id) &&
        Number(other.quantity) === quantity
    );

    const rangeProgress =
      ((discount - 10) / 80) * 100;

    return (
      <OfferCard key={offer.id}>
        {/* ================= OFFER HEADER ================= */}

        <OfferHeader>
          <OfferIdentity>
            <OfferNumber>
              {String(index + 1).padStart(2, "0")}
            </OfferNumber>

            <div>
              <OfferTitle>
                {quantity === 2
                  ? "Duo offer"
                  : `${quantity}-item offer`}
              </OfferTitle>

              <SmallText>
                Configure quantity and extra savings
              </SmallText>
            </div>
          </OfferIdentity>

          <RemoveButton
            type="button"
            aria-label={`Remove offer ${index + 1}`}
            onClick={() =>
              removeOffer(offer.id)
            }
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M5 6l1 14h12l1-14" />
              <path d="M10 10v6" />
              <path d="M14 10v6" />
            </svg>

            <span>Remove</span>
          </RemoveButton>
        </OfferHeader>

        <OfferBody>
          {/* ================= QUANTITY ================= */}

          <FieldGrid>
            <Field>
              <FieldLabel
                htmlFor={`${sectionId}-${offer.id}-quantity`}
              >
                Required quantity
              </FieldLabel>

              <Select
                id={`${sectionId}-${offer.id}-quantity`}
                value={quantity}
                onChange={(event) =>
                  updateOffer(offer.id, {
                    quantity: Number(
                      event.target.value
                    ),
                  })
                }
              >
                {Array.from(
                  { length: 19 },
                  (_, i) => i + 2
                ).map((value) => {
                  const alreadyUsed =
                    offers.some(
                      (other) =>
                        String(other.id) !==
                          String(offer.id) &&
                        Number(other.quantity) ===
                          value
                    );

                  return (
                    <option
                      key={value}
                      value={value}
                      disabled={alreadyUsed}
                    >
                      {value} items
                      {alreadyUsed
                        ? " — Already used"
                        : ""}
                    </option>
                  );
                })}
              </Select>

              <FieldHint>
                Number of products required to
                unlock this offer.
              </FieldHint>
            </Field>

            {/* ================= DISCOUNT TYPE ================= */}

            <Field>
              <FieldLabel
                htmlFor={`${sectionId}-${offer.id}-type`}
              >
                Discount applies to
              </FieldLabel>

              <Select
                id={`${sectionId}-${offer.id}-type`}
                value={discountType}
                onChange={(event) =>
                  updateOffer(offer.id, {
                    discount_type:
                      event.target.value,
                  })
                }
              >
                <option value="additional_items">
                  Additional items only
                </option>

                <option value="all_items">
                  All items
                </option>
              </Select>

              <FieldHint>
                {discountType === "all_items"
                  ? "Every item receives the extra discount."
                  : "The first item keeps its selling price."}
              </FieldHint>
            </Field>
          </FieldGrid>

          {/* ================= DISCOUNT CONTROL ================= */}

          <DiscountSection>
            <DiscountHeader>
              <div>
                <FieldLabel
                  htmlFor={`${sectionId}-${offer.id}-discount`}
                >
                  Extra discount percentage
                </FieldLabel>

                <FieldHint>
                  Applied to the current selling price.
                </FieldHint>
              </div>

              <PercentageInputWrapper>
                <PercentageInput
                  type="number"
                  min={10}
                  max={90}
                  step={1}
                  aria-label="Extra discount percentage"
                  value={discount}
                  onChange={(event) =>
                    updateOffer(offer.id, {
                      discount_percentage: clamp(
                        event.target.value,
                        10,
                        90
                      ),
                    })
                  }
                />

                <span>%</span>
              </PercentageInputWrapper>
            </DiscountHeader>

            <RangeInput
              id={`${sectionId}-${offer.id}-discount`}
              type="range"
              min={10}
              max={90}
              step={1}
              value={discount}
              $progress={rangeProgress}
              onChange={(event) =>
                updateOffer(offer.id, {
                  discount_percentage: Number(
                    event.target.value
                  ),
                })
              }
            />

            <RangeMarks>
              <span>10%</span>
              <span>30%</span>
              <span>50%</span>
              <span>70%</span>
              <span>90%</span>
            </RangeMarks>

            {/* QUICK DISCOUNT BUTTONS */}

            <DiscountPresets>
              {[
                10, 20, 30, 40, 50,
                60, 70, 80, 90,
              ].map((percentage) => (
                <PresetButton
                  key={percentage}
                  type="button"
                  $active={
                    discount === percentage
                  }
                  aria-pressed={
                    discount === percentage
                  }
                  onClick={() =>
                    updateOffer(offer.id, {
                      discount_percentage:
                        percentage,
                    })
                  }
                >
                  {percentage}%
                </PresetButton>
              ))}
            </DiscountPresets>
          </DiscountSection>

          {/* ================= OFFER DESCRIPTION ================= */}

          <OfferDescription>
            <DescriptionIcon>
              %
            </DescriptionIcon>

            <div>
              <strong>
                Buy {quantity} items & save
              </strong>

              <p>
                {discountType === "all_items"
                  ? `Customers receive an extra ${discount}% discount on all ${quantity} items.`
                  : quantity === 2
                    ? `Customers receive an extra ${discount}% discount on the second item.`
                    : `Customers receive an extra ${discount}% discount on ${quantity - 1} additional items.`}
              </p>
            </div>
          </OfferDescription>

          {/* ================= WARNINGS ================= */}

          {duplicateQuantity && (
            <Warning role="alert">
              Another offer uses the same quantity.
              Select a different quantity.
            </Warning>
          )}

          {hasLoss && (
            <Warning $danger role="alert">
              This offer would sell at least one
              variant combination below its
              product cost. Review your discount
              before saving.
            </Warning>
          )}

          {hasMissingCost && (
            <Warning>
              Some variants have no valid product
              cost. Their profit cannot be
              calculated reliably.
            </Warning>
          )}

          {/* ================= PRICE PREVIEW ================= */}

          <PreviewSection>
            <PreviewHeader>
              <div>
                <PreviewTitle>
                  Live pricing preview
                </PreviewTitle>

                <FieldHint>
                  Example using {quantity} units
                  of the same variant.
                </FieldHint>
              </div>

              <PreviewBadge>
                {previews.length} variants
              </PreviewBadge>
            </PreviewHeader>

            {!previews.length ? (
              <EmptyPreview>
                Add product variants with valid
                selling prices to preview this
                offer.
              </EmptyPreview>
            ) : (
              <TableScroll>
                <PreviewTable>
                  <thead>
                    <tr>
                      <th>Variant</th>
                      <th>Regular total</th>
                      <th>Offer total</th>
                      <th>Extra savings</th>
                      <th>Total discount</th>
                      <th>Product profit</th>
                    </tr>
                  </thead>

                  <tbody>
                    {previews.map(
                      (preview, variantIndex) => {
                        const hasCost =
                          num(preview.sku.cost) > 0;

                        return (
                          <tr
                            key={
                              preview.sku.id ||
                              preview.sku.sku_attr ||
                              variantIndex
                            }
                          >
                            <td>
                              <VariantName>
                                {getVariantLabel(
                                  preview.sku
                                )}
                              </VariantName>

                              <VariantSku>
                                {preview.sku.sku_attr ||
                                  "No SKU"}
                              </VariantSku>
                            </td>

                            <td>
                              <OriginalPrice>
                                {formatPrice(
                                  preview.originalTotal
                                )}
                              </OriginalPrice>
                            </td>

                            <td>
                              <FinalPrice>
                                {formatPrice(
                                  preview.bundleTotal
                                )}
                              </FinalPrice>
                            </td>

                            <td>
                              <SavingsValue>
                                {formatPrice(
                                  preview.extraSavings
                                )}
                              </SavingsValue>
                            </td>

                            <td>
                              <DiscountTag>
                                -{preview.totalDiscount}%
                              </DiscountTag>
                            </td>

                            <td>
                              {hasCost ? (
                                <ProfitValue
                                  $negative={
                                    preview.profit < 0
                                  }
                                >
                                  <strong>
                                    {formatPrice(
                                      preview.profit
                                    )}
                                  </strong>

                                  <small>
                                    {preview.margin}%
                                    margin
                                  </small>
                                </ProfitValue>
                              ) : (
                                <SmallText>
                                  —
                                </SmallText>
                              )}
                            </td>
                          </tr>
                        );
                      }
                    )}
                  </tbody>
                </PreviewTable>
              </TableScroll>
            )}

            <PreviewNote>
              Profit excludes shipping, taxes,
              advertising, payment fees and other
              business expenses. Mixed-variant
              bundles may have different totals.
            </PreviewNote>
          </PreviewSection>
        </OfferBody>
      </OfferCard>
    );
  };

  /* =====================================================
     MAIN RENDER
  ===================================================== */

  return (
    <Container>
      {/* ================= SECTION HEADER ================= */}

      <SectionHeader>
        <HeaderContent>
          <Eyebrow>
            Sales & promotions
          </Eyebrow>

          <SectionTitle>
            Bundle offers
          </SectionTitle>

          <SectionDescription>
            Encourage customers to purchase more
            products with exclusive quantity-based
            discounts.
          </SectionDescription>
        </HeaderContent>

        <ToggleWrapper>
          <ToggleLabel>
            {enabled ? "Enabled" : "Disabled"}
          </ToggleLabel>

          <Toggle
            type="button"
            role="switch"
            aria-label="Enable bundle offers"
            aria-checked={enabled}
            $enabled={enabled}
            onClick={toggleEnabled}
          >
            <ToggleThumb $enabled={enabled} />
          </Toggle>
        </ToggleWrapper>
      </SectionHeader>

      {/* ================= DISABLED STATE ================= */}

      {!enabled ? (
        <DisabledState>
          <EmptyIcon>
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="8"
                width="18"
                height="13"
                rx="1"
              />

              <path d="M3 12h18" />
              <path d="M12 8v13" />

              <path d="M12 8H8a3 3 0 1 1 3-3l1 3Z" />

              <path d="M12 8h4a3 3 0 1 0-3-3l-1 3Z" />
            </svg>
          </EmptyIcon>

          <EmptyTitle>
            Bundle offers are disabled
          </EmptyTitle>

          <EmptyDescription>
            Enable offers to create special
            discounts for customers purchasing
            multiple items.
          </EmptyDescription>

          <PrimaryButton
            type="button"
            onClick={toggleEnabled}
          >
            Enable bundle offers
          </PrimaryButton>
        </DisabledState>
      ) : (
        <>
          {/* ================= TOOLBAR ================= */}

          <Toolbar>
            <ToolbarInfo>
              <strong>
                Configured offers
              </strong>

              <SmallText>
                {offers.length}{" "}
                {offers.length === 1
                  ? "offer"
                  : "offers"}
              </SmallText>
            </ToolbarInfo>

            <PrimaryButton
              type="button"
              disabled={offers.length >= 19}
              onClick={addOffer}
            >
              <span className="plus">+</span>
              Add offer
            </PrimaryButton>
          </Toolbar>

          {/* ================= OFFER LIST ================= */}

          {!offers.length ? (
            <EmptyOffers>
              <EmptyIcon>
                %
              </EmptyIcon>

              <EmptyTitle>
                Create your first offer
              </EmptyTitle>

              <EmptyDescription>
                Start with a two-item offer and
                choose an extra discount between
                10% and 90%.
              </EmptyDescription>

              <PrimaryButton
                type="button"
                onClick={addOffer}
              >
                + Create offer
              </PrimaryButton>
            </EmptyOffers>
          ) : (
            <OfferList>
              {offers.map(renderOffer)}
            </OfferList>
          )}

          {/* ================= FOOTER ================= */}

          <SectionFooter>
            <FooterIcon>
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5" />
                <path d="M12 8h.01" />
              </svg>
            </FooterIcon>

            <span>
              Offer changes are included in your
              product form. Save the product to
              publish the updated offers.
            </span>
          </SectionFooter>
        </>
      )}
    </Container>
  );
}

/* =========================================================
   CONTAINER
========================================================= */

const Container = styled.section`
  --offer-ink: #242321;
  --offer-muted: #8b847a;
  --offer-line: #e8e3dc;
  --offer-gold: #9b815f;
  --offer-gold-dark: #795e3e;
  --offer-soft: #faf9f6;
  --offer-green: #52734d;

  width: 100%;
  min-width: 0;

  margin-top: 24px;

  background: #fff;

  border: 1px solid var(--offer-line);
  border-radius: 12px;

  box-sizing: border-box;

  color: var(--offer-ink);

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

/* =========================================================
   SECTION HEADER
========================================================= */

const SectionHeader = styled.div`
  display: flex;

  align-items: flex-start;
  justify-content: space-between;

  gap: 20px;

  padding: 24px;

  border-bottom: 1px solid var(--offer-line);

  @media (max-width: 600px) {
    padding: 18px 14px;
    gap: 12px;
  }
`;

const HeaderContent = styled.div`
  flex: 1;

  min-width: 0;

  display: grid;

  gap: 7px;
`;

const Eyebrow = styled.span`
  color: var(--offer-gold-dark);

  font-size: 10px;
  font-weight: 650;

  letter-spacing: 1.4px;

  text-transform: uppercase;
`;

const SectionTitle = styled.h2`
  margin: 0;

  color: var(--offer-ink);

  font-size: 22px;
  font-weight: 600;

  line-height: 1.3;

  @media (max-width: 600px) {
    font-size: 19px;
  }
`;

const SectionDescription = styled.p`
  max-width: 560px;

  margin: 0;

  color: var(--offer-muted);

  font-size: 12px;

  line-height: 1.7;
`;

/* =========================================================
   TOGGLE
========================================================= */

const ToggleWrapper = styled.div`
  display: flex;

  align-items: center;

  flex-shrink: 0;

  gap: 10px;

  padding-top: 4px;

  @media (max-width: 480px) {
    flex-direction: column-reverse;
    gap: 5px;
  }
`;

const ToggleLabel = styled.span`
  font-size: 11px;
  font-weight: 500;

  color: var(--offer-muted);
`;

const Toggle = styled.button`
  position: relative;

  width: 44px;
  height: 25px;

  padding: 0;

  border: none;
  border-radius: 20px;

  background: ${({ $enabled }) =>
    $enabled ? "#9b815f" : "#d9d5cf"};

  cursor: pointer;

  transition: background 0.2s ease;

  &:focus-visible {
    outline: 2px solid #9b815f;
    outline-offset: 3px;
  }
`;

const ToggleThumb = styled.span`
  position: absolute;

  top: 3px;
  left: 3px;

  width: 19px;
  height: 19px;

  border-radius: 50%;

  background: #fff;

  box-shadow: 0 1px 3px
    rgba(0, 0, 0, 0.12);

  transform: translateX(
    ${({ $enabled }) =>
      $enabled ? "19px" : "0"}
  );

  transition: transform 0.2s ease;
`;

/* =========================================================
   BUTTONS
========================================================= */

const PrimaryButton = styled.button`
  display: inline-flex;

  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  gap: 8px;

  min-height: 40px;

  padding: 10px 18px;

  border: 1px solid #242321;
  border-radius: 6px;

  background: #242321;

  color: #fff;

  font: inherit;

  font-size: 12px;
  font-weight: 550;

  cursor: pointer;

  transition:
    background 0.2s ease,
    border-color 0.2s ease;

  .plus {
    font-size: 19px;
    font-weight: 400;
    line-height: 1;
  }

  &:hover:not(:disabled) {
    background: #45413b;
    border-color: #45413b;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid #9b815f;
    outline-offset: 3px;
  }

  @media (max-width: 480px) {
    padding: 9px 13px;
    font-size: 11px;
  }
`;

/* =========================================================
   EMPTY STATES
========================================================= */

const DisabledState = styled.div`
  display: flex;

  flex-direction: column;

  align-items: center;

  gap: 12px;

  padding: 45px 20px;

  text-align: center;
`;

const EmptyOffers = styled(DisabledState)`
  margin: 0 24px 24px;

  background: var(--offer-soft);

  border: 1px dashed #ded7cd;
  border-radius: 8px;

  @media (max-width: 600px) {
    margin: 0 14px 14px;
  }
`;

const EmptyIcon = styled.div`
  width: 52px;
  height: 52px;

  display: flex;

  align-items: center;
  justify-content: center;

  margin-bottom: 4px;

  border-radius: 50%;

  background: #f0e9df;

  color: var(--offer-gold-dark);

  font-size: 24px;
  font-weight: 500;
`;

const EmptyTitle = styled.h3`
  margin: 0;

  font-size: 16px;
  font-weight: 600;

  color: var(--offer-ink);
`;

const EmptyDescription = styled.p`
  max-width: 360px;

  margin: 0 0 6px;

  color: var(--offer-muted);

  font-size: 12px;

  line-height: 1.7;
`;

/* =========================================================
   TOOLBAR
========================================================= */

const Toolbar = styled.div`
  display: flex;

  align-items: center;
  justify-content: space-between;

  gap: 12px;

  padding: 20px 24px;

  @media (max-width: 600px) {
    padding: 16px 14px;
  }
`;

const ToolbarInfo = styled.div`
  display: grid;

  gap: 5px;

  strong {
    color: var(--offer-ink);

    font-size: 13px;
    font-weight: 600;
  }
`;

const SmallText = styled.span`
  color: var(--offer-muted);

  font-size: 11px;

  line-height: 1.5;
`;

/* =========================================================
   OFFER LIST
========================================================= */

const OfferList = styled.div`
  display: grid;

  gap: 18px;

  padding: 0 24px 24px;

  @media (max-width: 600px) {
    padding: 0 14px 14px;
    gap: 14px;
  }
`;

const OfferCard = styled.div`
  width: 100%;
  min-width: 0;

  overflow: hidden;

  border: 1px solid var(--offer-line);
  border-radius: 9px;

  background: #fff;
`;

/* =========================================================
   OFFER HEADER
========================================================= */

const OfferHeader = styled.div`
  display: flex;

  align-items: center;
  justify-content: space-between;

  gap: 12px;

  padding: 16px 20px;

  background: var(--offer-soft);

  border-bottom: 1px solid var(--offer-line);

  @media (max-width: 600px) {
    padding: 14px 12px;
  }
`;

const OfferIdentity = styled.div`
  display: flex;

  align-items: center;

  gap: 12px;

  min-width: 0;
`;

const OfferNumber = styled.div`
  width: 36px;
  height: 36px;

  flex-shrink: 0;

  display: flex;

  align-items: center;
  justify-content: center;

  background: #eee6da;

  border: 1px solid #e6dccd;
  border-radius: 6px;

  color: var(--offer-gold-dark);

  font-size: 13px;
  font-weight: 600;
`;

const OfferTitle = styled.h3`
  margin: 0 0 3px;

  font-size: 14px;
  font-weight: 600;

  color: var(--offer-ink);
`;

const RemoveButton = styled.button`
  display: flex;

  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  gap: 6px;

  min-height: 32px;

  padding: 7px 10px;

  background: #fff;

  border: 1px solid var(--offer-line);
  border-radius: 5px;

  color: #a05c52;

  font: inherit;

  font-size: 11px;

  cursor: pointer;

  transition: all 0.2s ease;

  &:hover {
    background: #fff4f2;
    border-color: #dfb9b1;
  }

  &:focus-visible {
    outline: 2px solid #a05c52;
    outline-offset: 2px;
  }

  @media (max-width: 480px) {
    span {
      display: none;
    }
  }
`;

/* =========================================================
   OFFER BODY
========================================================= */

const OfferBody = styled.div`
  display: grid;

  gap: 22px;

  min-width: 0;

  padding: 22px 20px;

  @media (max-width: 600px) {
    padding: 16px 12px;
    gap: 18px;
  }
`;

/* =========================================================
   FORM FIELDS
========================================================= */

const FieldGrid = styled.div`
  display: grid;

  grid-template-columns:
    repeat(2, minmax(0, 1fr));

  gap: 18px;

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
`;

const Field = styled.div`
  display: grid;

  align-content: start;

  gap: 8px;

  min-width: 0;
`;

const FieldLabel = styled.label`
  display: block;

  color: var(--offer-ink);

  font-size: 12px;
  font-weight: 600;

  line-height: 1.5;
`;

const FieldHint = styled.span`
  display: block;

  color: var(--offer-muted);

  font-size: 11px;

  line-height: 1.6;
`;

const Select = styled.select`
  width: 100%;

  min-width: 0;

  height: 43px;

  padding: 0 12px;

  background: #fff;

  border: 1px solid var(--offer-line);
  border-radius: 6px;

  color: var(--offer-ink);

  font: inherit;

  font-size: 12px;

  outline: none;

  cursor: pointer;

  &:focus {
    border-color: var(--offer-gold);

    box-shadow: 0 0 0 2px
      rgba(155, 129, 95, 0.1);
  }

  option:disabled {
    color: #b7b0a7;
  }
`;

/* =========================================================
   DISCOUNT CONTROL
========================================================= */

const DiscountSection = styled.div`
  display: grid;

  gap: 15px;

  padding: 20px;

  background: var(--offer-soft);

  border: 1px solid var(--offer-line);
  border-radius: 8px;

  @media (max-width: 600px) {
    padding: 14px 12px;
    gap: 12px;
  }
`;

const DiscountHeader = styled.div`
  display: flex;

  align-items: center;
  justify-content: space-between;

  gap: 12px;

  > div:first-child {
    display: grid;
    gap: 5px;
  }
`;

const PercentageInputWrapper = styled.div`
  display: flex;

  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  gap: 2px;

  padding: 6px 10px;

  background: #fff;

  border: 1px solid #e2d8ca;
  border-radius: 7px;

  color: var(--offer-gold-dark);

  font-size: 23px;
  font-weight: 600;

  @media (max-width: 480px) {
    font-size: 19px;
    padding: 5px 8px;
  }
`;

const PercentageInput = styled.input`
  width: 43px;

  padding: 0;

  background: transparent;

  border: none;

  color: inherit;

  font: inherit;

  text-align: center;

  outline: none;

  appearance: textfield;

  &::-webkit-inner-spin-button,
  &::-webkit-outer-spin-button {
    appearance: none;
    margin: 0;
  }

  @media (max-width: 480px) {
    width: 35px;
  }
`;

/* =========================================================
   RANGE SLIDER
========================================================= */

const RangeInput = styled.input`
  width: 100%;
  height: 6px;

  margin: 12px 0 4px;

  appearance: none;

  border: none;
  border-radius: 20px;

  background: ${({ $progress }) =>
    `linear-gradient(
      to right,
      #9b815f 0%,
      #9b815f ${$progress}%,
      #e6e0d7 ${$progress}%,
      #e6e0d7 100%
    )`};

  outline: none;

  cursor: pointer;

  &::-webkit-slider-thumb {
    appearance: none;

    width: 21px;
    height: 21px;

    background: #9b815f;

    border: 3px solid #fff;
    border-radius: 50%;

    box-shadow: 0 0 0 1px #9b815f;

    cursor: grab;
  }

  &::-moz-range-thumb {
    width: 16px;
    height: 16px;

    background: #9b815f;

    border: 3px solid #fff;
    border-radius: 50%;

    box-shadow: 0 0 0 1px #9b815f;

    cursor: grab;
  }

  &:focus-visible {
    outline: 2px solid #9b815f;
    outline-offset: 8px;
  }
`;

const RangeMarks = styled.div`
  display: flex;

  justify-content: space-between;

  color: var(--offer-muted);

  font-size: 10px;

  font-variant-numeric: tabular-nums;
`;

/* =========================================================
   DISCOUNT PRESETS
========================================================= */

const DiscountPresets = styled.div`
  display: grid;

  grid-template-columns:
    repeat(9, minmax(0, 1fr));

  gap: 6px;

  @media (max-width: 900px) {
    grid-template-columns:
      repeat(5, minmax(0, 1fr));
  }

  @media (max-width: 480px) {
    grid-template-columns:
      repeat(3, minmax(0, 1fr));
  }
`;

const PresetButton = styled.button`
  min-height: 36px;

  padding: 8px 4px;

  border: 1px solid
    ${({ $active }) =>
      $active ? "#9b815f" : "#e5e0d8"};

  border-radius: 5px;

  background: ${({ $active }) =>
    $active ? "#eee5d8" : "#fff"};

  color: ${({ $active }) =>
    $active ? "#795e3e" : "#777168"};

  font: inherit;

  font-size: 11px;
  font-weight: ${({ $active }) =>
    $active ? 650 : 500};

  cursor: pointer;

  transition: all 0.2s ease;

  &:hover {
    border-color: #9b815f;
    color: #795e3e;
  }

  &:focus-visible {
    outline: 2px solid #9b815f;
    outline-offset: 2px;
  }
`;

/* =========================================================
   OFFER DESCRIPTION
========================================================= */

const OfferDescription = styled.div`
  display: flex;

  align-items: flex-start;

  gap: 12px;

  padding: 15px;

  background: #f6f2eb;

  border: 1px solid #ebe2d5;
  border-radius: 6px;

  strong {
    display: block;

    color: var(--offer-gold-dark);

    font-size: 12px;
    font-weight: 600;

    line-height: 1.5;
  }

  p {
    margin: 5px 0 0;

    color: #8b7b67;

    font-size: 11px;

    line-height: 1.7;
  }
`;

const DescriptionIcon = styled.span`
  width: 30px;
  height: 30px;

  flex-shrink: 0;

  display: flex;

  align-items: center;
  justify-content: center;

  background: #e9decd;

  border-radius: 5px;

  color: var(--offer-gold-dark);

  font-size: 15px;
  font-weight: 600;
`;

/* =========================================================
   WARNINGS
========================================================= */

const Warning = styled.div`
  padding: 12px 14px;

  border: 1px solid
    ${({ $danger }) =>
      $danger ? "#e8c1bb" : "#e9d8b8"};

  border-radius: 6px;

  background: ${({ $danger }) =>
    $danger ? "#fff3f1" : "#fffaf0"};

  color: ${({ $danger }) =>
    $danger ? "#a7473b" : "#96723e"};

  font-size: 12px;

  line-height: 1.6;
`;

/* =========================================================
   PREVIEW SECTION
========================================================= */

const PreviewSection = styled.div`
  display: grid;

  gap: 12px;

  min-width: 0;
`;

const PreviewHeader = styled.div`
  display: flex;

  align-items: center;
  justify-content: space-between;

  flex-wrap: wrap;

  gap: 10px;
`;

const PreviewTitle = styled.h4`
  margin: 0 0 4px;

  color: var(--offer-ink);

  font-size: 13px;
  font-weight: 600;
`;

const PreviewBadge = styled.span`
  padding: 5px 9px;

  background: #f5f2ed;

  border-radius: 4px;

  color: var(--offer-muted);

  font-size: 10px;
`;

const EmptyPreview = styled.div`
  padding: 22px 16px;

  border: 1px dashed var(--offer-line);
  border-radius: 6px;

  background: var(--offer-soft);

  color: var(--offer-muted);

  font-size: 12px;

  line-height: 1.6;

  text-align: center;
`;

/* =========================================================
   PRICE TABLE
========================================================= */

const TableScroll = styled.div`
  width: 100%;
  min-width: 0;

  max-height: 340px;

  overflow: auto;

  border: 1px solid var(--offer-line);
  border-radius: 7px;

  scrollbar-width: thin;

  scrollbar-color: #d9cdbd transparent;

  &::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }

  &::-webkit-scrollbar-thumb {
    background: #d9cdbd;
    border-radius: 8px;
  }
`;

const PreviewTable = styled.table`
  width: 100%;
  min-width: 680px;

  border-collapse: separate;
  border-spacing: 0;

  text-align: left;

  th {
    position: sticky;

    top: 0;

    z-index: 1;

    padding: 12px;

    background: #f7f5f1;

    border-bottom: 1px solid var(--offer-line);

    color: var(--offer-muted);

    font-size: 10px;
    font-weight: 600;

    white-space: nowrap;
  }

  td {
    padding: 14px 12px;

    border-bottom: 1px solid #efebe5;

    color: var(--offer-ink);

    font-size: 12px;

    vertical-align: middle;

    font-variant-numeric: tabular-nums;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }

  tbody tr:hover {
    background: #fcfbf9;
  }

  th:not(:first-child),
  td:not(:first-child) {
    text-align: right;
    white-space: nowrap;
  }
`;

const VariantName = styled.strong`
  display: block;

  max-width: 180px;

  color: var(--offer-ink);

  font-size: 12px;
  font-weight: 550;

  line-height: 1.5;

  overflow-wrap: anywhere;
`;

const VariantSku = styled.span`
  display: block;

  max-width: 180px;

  margin-top: 4px;

  color: var(--offer-muted);

  font-size: 10px;

  overflow-wrap: anywhere;
`;

const OriginalPrice = styled.span`
  color: var(--offer-muted);

  text-decoration: line-through;
`;

const FinalPrice = styled.strong`
  color: var(--offer-ink);

  font-size: 13px;
  font-weight: 600;
`;

const SavingsValue = styled.span`
  color: var(--offer-green);

  font-size: 12px;
  font-weight: 550;
`;

const DiscountTag = styled.span`
  display: inline-block;

  padding: 4px 7px;

  background: #f0e8dc;

  border-radius: 4px;

  color: var(--offer-gold-dark);

  font-size: 10px;
  font-weight: 600;
`;

const ProfitValue = styled.div`
  display: grid;

  gap: 4px;

  color: ${({ $negative }) =>
    $negative ? "#b44435" : "#52734d"};

  strong {
    font-size: 12px;
    font-weight: 600;
  }

  small {
    font-size: 10px;
    font-weight: 400;
  }
`;

const PreviewNote = styled.p`
  margin: 0;

  color: var(--offer-muted);

  font-size: 10px;

  line-height: 1.7;
`;

/* =========================================================
   SECTION FOOTER
========================================================= */

const SectionFooter = styled.div`
  display: flex;

  align-items: flex-start;

  gap: 10px;

  padding: 16px 24px;

  background: var(--offer-soft);

  border-top: 1px solid var(--offer-line);

  border-radius: 0 0 12px 12px;

  color: var(--offer-muted);

  font-size: 11px;

  line-height: 1.7;

  @media (max-width: 600px) {
    padding: 14px;
  }
`;

const FooterIcon = styled.span`
  display: flex;

  align-items: center;

  flex-shrink: 0;

  color: var(--offer-gold);

  padding-top: 1px;
`;
