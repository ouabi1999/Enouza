
import React from "react";
import styled from "styled-components";

const ChristmasGreeting = ({ productData }) => {
  const hasBundleOffer =
    productData?.bundle_offers?.enabled === true;

  return (
    <OfferContainer>
      <OfferBar>
        <GiftIcon />

        <OfferText>
          {hasBundleOffer ? (
            <>
              Buy 2, Get Extra <strong>30% Off </strong> Your Second Item
             
            </>
          ) : (
            <>
              Enjoy <strong>Up To 25% Off</strong> Selected Designs
            </>
          )}
        </OfferText>
      </OfferBar>

    </OfferContainer>
  );
};

export default ChristmasGreeting;

/* CONTAINER */

const OfferContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;

  width: 100%;
  margin-top: 15px;
`;

/* OFFER BAR */

const OfferBar = styled.div`
  display: flex;
  align-items: center;
  gap: 13px;

  width: fit-content;
  max-width: 100%;
  min-height: 43px;
  padding: 8px 17px;

  box-sizing: border-box;

  background: #f3f1eb;
  border: 1px solid rgba(177, 155, 119, 0.13);
  border-radius: 7px;

  transition:
    background 0.25s ease,
    border-color 0.25s ease;

  &:hover {
    background: #efede6;
    border-color: rgba(177, 155, 119, 0.3);
  }

  @media (max-width: 600px) {
    width: 100%;
    min-height: 42px;
    padding: 9px 12px;
    gap: 10px;
  }
`;

/* GIFT ICON */

const GiftIcon = () => (
  <svg
    width="25"
    height="25"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#8D795B"
    strokeWidth="1.45"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{
      flexShrink: 0,
    }}
    aria-hidden="true"
  >
    <rect x="3" y="9" width="18" height="12" rx="1.8" />
    <path d="M12 9v12" />
    <path d="M3 13h18" />
    <path d="M12 9H7.5a2.5 2.5 0 1 1 2.5-2.5L12 9Z" />
    <path d="M12 9h4.5a2.5 2.5 0 1 0-2.5-2.5L12 9Z" />
  </svg>
);

/* TEXT */

const OfferText = styled.p`
  margin: 0;

  color: #393731;

  font-family: Arial, sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.005em;

  strong {
    color: #292720;
    font-weight: 600;
  }

  @media (max-width: 600px) {
    font-size: 12px;
    line-height: 1.5;
  }

  @media (max-width: 380px) {
    font-size: 11px;
  }
`;

const OfferDivider = styled.span`
  display: inline-block;
  margin: 0 5px;
  color: #ad9672;
  font-weight: 400;
`;
