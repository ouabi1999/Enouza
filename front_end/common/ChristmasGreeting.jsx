import React from "react";
import styled from "styled-components";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";

const ChristmasGreeting = () => {
  return (
    <Banner>
      <Accent />

      <SantaHat viewBox="0 0 100 75" aria-hidden="true">
        <path
          d="M17 53 C20 27 47 5 76 9 C68 22 70 39 85 51 Z"
          fill="#A83D3D"
        />
        <path
          d="M17 53 C34 43 65 43 85 51 C92 54 92 64 84 67 C61 76 28 72 14 64 C7 60 10 54 17 53 Z"
          fill="#F8F3E9"
        />
        <circle cx="77" cy="10" r="10" fill="#F8F3E9" />
        <path
          d="M17 53 C35 45 64 44 85 51"
          fill="none"
          stroke="#D8CBB7"
          strokeWidth="2"
        />
      </SantaHat>

      <Content>
        <Eyebrow>
          <AutoAwesomeOutlinedIcon />
          A CHRISTMAS WISH FROM ENOUZA
        </Eyebrow>

        <Main>
          Let your home <Highlight>glow</Highlight> with joy.
        </Main>

        <Offer>BUY 2 GET 25% OFF</Offer>

        <Caption>ON YOUR SECOND ITEM</Caption>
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
   STYLES
========================= */

const Banner = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: clamp(105px, 11vw, 116px);
  margin-bottom: 12px;
  padding: 12px 10px;
  overflow: hidden;

  background: linear-gradient(
    110deg,
    #eee3ce 0%,
    #e8d8b8 50%,
    #eee4d1 100%
  );

  border: 1px solid #d5c3a1;
  border-radius: 3px;
  box-sizing: border-box;
`;

const Accent = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;

  background: linear-gradient(
    180deg,
    #a99a68,
    #82854c,
    #a99a68
  );
`;

const SantaHat = styled.svg`
  position: absolute;
  top: clamp(3px, 1vw, 6px);
  right: clamp(7px, 2vw, 12px);

  width: clamp(34px, 5vw, 54px);
  height: auto;

  transform: rotate(12deg);
  pointer-events: none;
`;

const Content = styled.div`
  position: relative;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  width: 100%;
  text-align: center;

  padding: 0 clamp(12px, 7vw, 65px);
  box-sizing: border-box;
`;

const Eyebrow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;

  color: #82854c;

  font-size: clamp(7px, 0.85vw, 8px);
  font-weight: 700;
  letter-spacing: clamp(1px, 0.2vw, 1.8px);
  line-height: 1.4;

  margin-bottom: 5px;

  svg {
    font-size: clamp(11px, 1.2vw, 13px);
  }
`;

const Main = styled.h3`
  margin: 0;

  color: #37352e;

  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(19px, 2.2vw, 25px);
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: -0.5px;
`;

const Highlight = styled.span`
  color: #82854c;
  font-style: italic;
`;

const Offer = styled.div`
  margin-top: 6px;

  color: #71613f;

  font-size: clamp(10px, 1.05vw, 12px);
  font-weight: 800;
  letter-spacing: clamp(1px, 0.2vw, 2px);
  line-height: 1.3;
`;

const Caption = styled.div`
  margin-top: 2px;

  color: #8c8069;

  font-size: clamp(7px, 0.75vw, 8px);
  font-weight: 600;
  letter-spacing: 1.2px;
  line-height: 1.3;
`;

const Decoration = styled.div`
  position: absolute;
  right: clamp(12px, 3vw, 28px);
  bottom: 12px;

  color: rgba(130, 133, 76, 0.55);
  pointer-events: none;
`;

const Star = styled.span`
  display: block;
  font-size: clamp(13px, 1.7vw, 19px);
`;

const SmallStar = styled.span`
  position: absolute;
  top: -13px;
  left: -12px;

  font-size: clamp(9px, 1vw, 12px);
`;