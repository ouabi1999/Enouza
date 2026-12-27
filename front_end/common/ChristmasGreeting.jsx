
import React from "react";
import styled, { keyframes } from "styled-components";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";

const ChristmasGreeting = () => {
  const snowflakes = Array.from({ length: 12 }, (_, i) => i);

  return (
    <Banner>
      <Accent />

      {snowflakes.map((flake) => (
        <Snowflake key={flake} $index={flake}>
          ❄
        </Snowflake>
      ))}

      <SantaHat viewBox="0 0 100 80" aria-hidden="true">
        <path
          d="M17 57 C24 31 44 12 77 9 C70 26 75 40 87 51 L17 57Z"
          fill="#A83D3D"
        />
        <path
          d="M17 57 C35 45 63 44 87 51 L91 62 C67 55 38 59 16 67 C11 64 12 59 17 57Z"
          fill="#F8F3E9"
        />
        <path
          d="M77 9 C84 5 91 9 91 17 C91 24 83 28 77 23 C73 19 73 13 77 9Z"
          fill="#F8F3E9"
        />
        <path
          d="M24 52 C37 42 57 34 74 28"
          stroke="#D77B70"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".55"
        />
      </SantaHat>

      <Content>
        <Eyebrow>
          <AutoAwesomeOutlinedIcon />
          A CHRISTMAS WISH FROM ENOUZA
        </Eyebrow>

        <Main>
          Let your home glow with <em>joy.</em>
        </Main>

        <Offer>
          BUY 2 <span>GET 25% OFF</span>
        </Offer>

        <Caption>ON YOUR SECOND ITEM</Caption>
      </Content>

      <Decoration aria-hidden="true">
        <span>✦</span>
        <i>✧</i>
        <b>✳</b>
      </Decoration>
    </Banner>
  );
};

export default ChristmasGreeting;

const snowfall = keyframes`
  0% {
    transform: translateY(-12px) rotate(0deg);
    opacity: 0;
  }
  15% {
    opacity: .65;
  }
  85% {
    opacity: .5;
  }
  100% {
    transform: translateY(125px) rotate(180deg);
    opacity: 0;
  }
`;

const Banner = styled.section`
  position: relative;
  width: 100%;
  min-height: 108px;
  margin-bottom: 12px;
  padding: 12px 20px;
  box-sizing: border-box;
  overflow: hidden;

  display: flex;
  align-items: center;
  justify-content: center;

  background: linear-gradient(
    110deg,
    #eee3ce 0%,
    #e8d8b8 48%,
    #eee4d1 100%
  );

  border: 1px solid #d5c3a1;
  color: #302d25;

  @media (max-width: 600px) {
    min-height: 105px;
    padding: 12px 10px;
\  }

  @media (prefers-reduced-motion: reduce) {
    * {
      animation: none !important;
    }
  }
`;

const Accent = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: linear-gradient(
    to bottom,
    #a99a68,
    #82854c,
    #a99a68
  );
`;

const SantaHat = styled.svg`
  position: absolute;
  top: -5px;
  right: 12px;
  width: 54px;
  height: 45px;
  transform: rotate(12deg);
  filter: drop-shadow(0 2px 2px rgba(65, 48, 34, 0.12));

  @media (max-width: 600px) {
    width: 43px;
    height: 37px;
    right: 5px;
    top: -3px;
  }
`;

const Snowflake = styled.span`
  position: absolute;
  top: -12px;
  left: ${({ $index }) => `${5 + (($index * 17) % 91)}%`};
  color: #fffdf6;
  font-size: ${({ $index }) => `${7 + ($index % 3) * 3}px`};
  opacity: 0;
  pointer-events: none;

  animation: ${snowfall}
    ${({ $index }) => `${3 + ($index % 4)}s`}
    linear
    ${({ $index }) => `${($index % 6) * -0.8}s`}
    infinite;
`;

const Content = styled.div`
  position: relative;
  width: 100%;
  text-align: center;
 
`;

const Eyebrow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-bottom: 5px;

  color: #777746;
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 2px;

  svg {
    font-size: 13px;
  }

  @media (max-width: 400px) {
    font-size: 7px;
    letter-spacing: 1.3px;
  }
`;

const Main = styled.h2`
  margin: 0 0 7px;
  color: #302d25;

  font-family: Georgia, "Times New Roman", serif;
  font-size: 25px;
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: -0.7px;

  em {
    color: #777b45;
    font-weight: 400;
  }

  @media (max-width: 400px) {
    font-size: 19px;
  }
`;

const Offer = styled.div`
  color: #302d25;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1.5px;

  span {
    color: #737943;
  }

  @media (max-width: 400px) {
    font-size: 11px;
  }
`;

const Caption = styled.div`
  margin-top: 3px;
  color: #897454;
  font-size: 7px;
  letter-spacing: 2px;
`;

const Decoration = styled.div`
  position: absolute;
  right: 24px;
  top: 50%;
  width: 55px;
  height: 65px;
  transform: translateY(-50%);
  color: #9c895f;
  pointer-events: none;
  opacity: 0.4;

  span {
    position: absolute;
    top: 0;
    right: 8px;
    font-size: 31px;
  }

  i {
    position: absolute;
    bottom: 0;
    left: 0;
    font-size: 23px;
    font-style: normal;
  }

  b {
    position: absolute;
    top: 19px;
    left: 15px;
    font-size: 12px;
    font-weight: 400;
  }

  @media (max-width: 600px) {
    right: 5px;
    opacity: 0.2;
    transform: translateY(-50%) scale(0.75);
    transform-origin: right center;
  }
`;
