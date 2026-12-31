
import styled from "styled-components";

const NewYearGreeting = ({ productData }) => {
  const hasBundleOffer =
    productData?.bundle_offers?.enabled === true;

  return (
    <Banner>
      <Accent />

      <Content>
        <BrandHeader>
          <BrandLine />
          <BrandName>ENOUZA</BrandName>
          <BrandLine />
        </BrandHeader>


        <Main>
          A New Year, <Highlight>A New Light.</Highlight>
        </Main>

        <Subtitle>
          Wishing you a beautiful year filled with warmth,
          inspiration and new beginnings.
        </Subtitle>

        {hasBundleOffer ? (
          <Offer>
            <OfferMain>BUY 2 · GET EXTRA 30% OFF</OfferMain>
            <OfferCaption>ON YOUR SECOND ITEM</OfferCaption>
          </Offer>
        ) : (
          <Offer>
            <OfferMain>ENJOY UP TO 25% OFF</OfferMain>
          </Offer>
        )}
      </Content>

      <Decoration>
        <Star>✧</Star>
        <SmallStar>✦</SmallStar>
        <TinyStar>✧</TinyStar>
      </Decoration>
    </Banner>
  );
};

export default NewYearGreeting;

/* BANNER */

const Banner = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 158px;
  padding: 14px;
  margin-bottom: 12px;
  overflow: hidden;
  box-sizing: border-box;

  background:
    radial-gradient(
      circle at 90% 15%,
      rgba(190, 160, 112, 0.13),
      transparent 35%
    ),
    #f5f0e5;

  border: 1px solid #e1d7c5;
  border-radius: 4px;

  @media (max-width: 600px) {
    min-height: 155px;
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
    #d8c29b,
    #a88a59,
    #d8c29b
  );
`;

/* CONTENT */

const Content = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  width: 100%;
  padding: 0 30px;
  box-sizing: border-box;
  text-align: center;
`;

const BrandHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;

  width: 100%;
  max-width: 210px;
  margin-bottom: 8px;
`;

const BrandName = styled.span`
  color: #80643b;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 5px;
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

const Eyebrow = styled.span`
  color: #a18456;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 3px;
  margin-bottom: 5px;
`;

const Main = styled.h3`
  margin: 0;
  color: #292824;

  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(18px, 2.2vw, 23px);
  font-weight: 400;
  line-height: 1.25;
  letter-spacing: -0.5px;
`;

const Highlight = styled.span`
  color: #a17b42;
  font-style: italic;
`;

const Subtitle = styled.p`
  margin: 6px 0 0;
  color: #777064;

  font-family: Georgia, "Times New Roman", serif;
  font-size: 11px;
  font-weight: 400;
  line-height: 1.5;

  @media (max-width: 600px) {
    max-width: 270px;
    font-size: 10px;
  }
`;

/* OFFER */

const Offer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;

  margin-top: 10px;
  padding: 6px 19px;

  border-top: 1px solid rgba(166, 138, 91, 0.45);
  border-bottom: 1px solid rgba(166, 138, 91, 0.45);
`;

const OfferMain = styled.div`
  color: #292824;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 1.5px;
  line-height: 1.5;

  @media (max-width: 600px) {
    font-size: 11px;
    letter-spacing: 1px;
  }
`;

const OfferCaption = styled.div`
  color: #a17b42;
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 1.5px;
`;

/* DECORATION */

const Decoration = styled.div`
  position: absolute;
  right: 20px;
  top: 22px;
  color: rgba(166, 138, 91, 0.65);
  pointer-events: none;

  @media (max-width: 600px) {
    right: 9px;
    top: 12px;
  }
`;

const Star = styled.span`
  font-size: 25px;
`;

const SmallStar = styled.span`
  position: absolute;
  top: 25px;
  left: -16px;
  font-size: 12px;
`;

const TinyStar = styled.span`
  position: absolute;
  top: -12px;
  left: -13px;
  font-size: 10px;
`;
