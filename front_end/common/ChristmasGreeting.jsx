
import styled from "styled-components";

const ChristmasGreeting = ({ productData }) => {
  const hasBundleOffer =
    productData?.bundle_offers?.enabled === true;

  return (
    <Banner>
      <Accent />

      <SantaHat viewBox="0 0 100 75" aria-hidden="true">
        <path
          d="M17 53 C20 27 47 5 76 9 C68 22 70 39 85 51 Z"
          fill="#873F3B"
        />
        <path
          d="M17 53 C34 43 65 43 85 51 C92 54 92 64 84 67 C61 76 28 72 14 64 C7 60 10 54 17 53 Z"
          fill="#F9F6EF"
        />
        <circle cx="77" cy="10" r="10" fill="#F9F6EF" />
        <path
          d="M17 53 C35 45 64 44 85 51"
          fill="none"
          stroke="#DED5C8"
          strokeWidth="2"
        />
      </SantaHat>

      <Content>
        <BrandHeader>
          <BrandLine />
          <BrandName>ENOUZA</BrandName>
          <BrandLine />
        </BrandHeader>

        <Main>
          Wishing you a warm and wonderful
          <Highlight> Christmas.</Highlight>
        </Main>

        {hasBundleOffer ? (
          <Offer>
            <OfferMain>BUY 2 · GET EXTRA 25% OFF</OfferMain>
            <OfferCaption>ON YOUR SECOND ITEM</OfferCaption>
          </Offer>
        ) : (
          <Offer>
            <OfferMain>ENJOY UP TO 25% OFF</OfferMain>
          </Offer>
        )}
      </Content>

      <Decoration>
        <Star>✦</Star>
        <SmallStar>✧</SmallStar>
      </Decoration>
    </Banner>
  );
};

export default ChristmasGreeting;

/* =========================
   BANNER
========================= */

const Banner = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 146px;
  padding: 12px;
  margin-bottom: 12px;
  overflow: hidden;
  box-sizing: border-box;

  background: #f0e7cd;
  border: 1px solid #DED5C8;
  border-radius: 4px;

  @media (max-width: 600px) {
    min-height: 140px;
    padding: 12px 8px;
  }
`;

const Accent = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;

  background: linear-gradient(
    180deg,
    #C7B394,
    #A68A5B,
    #C7B394
  );
`;

/* =========================
   SANTA DETAIL
========================= */

const SantaHat = styled.svg`
  position: absolute;
  top: clamp(5px, 1vw, 9px);
  right: clamp(8px, 2vw, 17px);

  width: clamp(35px, 5vw, 49px);
  height: auto;

  transform: rotate(12deg);
  z-index: 2;
  pointer-events: none;
`;

/* =========================
   CONTENT
========================= */

const Content = styled.div`
  position: relative;
  z-index: 1;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  width: 100%;
  padding: 0 40px;
  box-sizing: border-box;
  text-align: center;

  @media (max-width: 600px) {
    padding: 0 28px;
  }
`;

/* =========================
   ENOUZA BRAND HEADER
========================= */

const BrandHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;

  width: 100%;
  max-width: 230px;
  margin-bottom: 9px;

  @media (max-width: 600px) {
    max-width: 190px;
    gap: 9px;
    margin-bottom: 8px;
  }
`;

const BrandName = styled.span`
  color: #80643b;

  font-family: Georgia, "Times New Roman", serif;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 5px;
  line-height: 1;

  @media (max-width: 600px) {
    font-size: 11px;
    letter-spacing: 4px;
  }
`;

const BrandLine = styled.span`
  flex: 1;
  height: 1px;

  background: linear-gradient(
    90deg,
    transparent,
    #b99a69
  );

  &:last-child {
    background: linear-gradient(
      90deg,
      #b99a69,
      transparent
    );
  }
`;

const Main = styled.h3`
  margin: 0;
  color: #292824;

  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(17px, 2vw, 20px);
  font-weight: 400;
  line-height: 1.18;
  letter-spacing: -0.5px;

  @media (max-width: 600px) {
    line-height: 1.2;
  }
`;

const Highlight = styled.span`
  color: #a16e16;
  font-style: italic;
`;

/* =========================
   OFFER
========================= */

const Offer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;

  margin-top: 11px;
  padding: 7px 19px 6px;

  border-top: 1px solid rgba(166, 138, 91, 0.45);
  border-bottom: 1px solid rgba(166, 138, 91, 0.45);

  @media (max-width: 600px) {
    margin-top: 9px;
    padding: 6px 16px 5px;
  }
`;

const OfferMain = styled.div`
  color: #292824;

  font-size: clamp(12px, 1.20vw, 14px);
  font-weight: 800;
  letter-spacing: 1.7px;
  line-height: 1.45;

  @media (max-width: 600px) {
    font-size: 12px;
    letter-spacing: 1.3px;
  }
`;

const OfferCaption = styled.div`
  margin-top: 2px;
  color: #a16e16;

  font-size: 8px;
  font-weight: 600;
  letter-spacing: 1.5px;
  line-height: 1.5;
`;

/* =========================
   DECORATION
========================= */

const Decoration = styled.div`
  position: absolute;
  right: clamp(12px, 3vw, 25px);
  bottom: 15px;

  color: rgba(166, 138, 91, 0.65);
  pointer-events: none;
`;

const Star = styled.span`
  display: block;
  font-size: 17px;
`;

const SmallStar = styled.span`
  position: absolute;
  top: -13px;
  left: -12px;

  font-size: 11px;
`;
