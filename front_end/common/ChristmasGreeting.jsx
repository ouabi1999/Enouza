
import React from "react";
import styled, { keyframes } from "styled-components";

const ChristmasGreeting = () => {
  const snowflakes = Array.from({ length: 24 }, (_, i) => i);

  return (
    <Banner>
      <Background aria-hidden="true">
        <Moon />
        <Star $top="18%" $left="42%" />
        <Star $top="55%" $left="48%" />
        <Star $top="25%" $right="12%" />
        <Star $top="65%" $right="35%" />

        {snowflakes.map((i) => (
          <Snowflake key={i} $index={i}>
            <span />
          </Snowflake>
        ))}

        <DistantVillage>
          <House $height="30px" />
          <House $height="43px" />
          <PineTree $height="39px" />
          <House $height="25px" />
          <PineTree $height="48px" />
        </DistantVillage>

        <SnowGround />
      </Background>

      <Message>
        <Eyebrow>ENOUZA · SEASON'S GREETINGS</Eyebrow>
        <Title>Merry Christmas</Title>
        <Subtitle>
          May your home shine with warmth and joy.
        </Subtitle>

        <Offer>
          <OfferText>BUY 2</OfferText>
          <OfferSeparator />
          <OfferText>GET</OfferText>
          <Discount>25% OFF</Discount>
          <SecondItem>THE SECOND ITEM</SecondItem>
        </Offer>
      </Message>

      <SantaScene aria-hidden="true">
        <svg
          viewBox="0 0 440 190"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
        >
          <defs>
            <linearGradient id="deerCoat" x1="30" y1="35" x2="140" y2="145">
              <stop stopColor="#EBC18D" />
              <stop offset="1" stopColor="#A96D3C" />
            </linearGradient>

            <linearGradient id="deerCream" x1="40" y1="45" x2="90" y2="120">
              <stop stopColor="#FFF0D7" />
              <stop offset="1" stopColor="#DDBB91" />
            </linearGradient>

            <linearGradient id="antlerGold" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#F6DCA6" />
              <stop offset="1" stopColor="#B48449" />
            </linearGradient>

            <linearGradient id="sleighRed" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#D94B45" />
              <stop offset="1" stopColor="#8D202C" />
            </linearGradient>

            <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#F8E2AF" />
              <stop offset=".55" stopColor="#D2A45D" />
              <stop offset="1" stopColor="#A87537" />
            </linearGradient>

            <linearGradient id="santaCoat" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#E64C48" />
              <stop offset="1" stopColor="#A91F2D" />
            </linearGradient>
          </defs>

          {/* Soft snow trail */}
          <path
            d="M8 163 Q90 151 158 163 T310 160 Q370 154 431 164"
            stroke="#E8D9C1"
            strokeWidth="5"
            strokeLinecap="round"
            opacity=".7"
          />

          {/* Reindeer antlers */}
          <g
            stroke="url(#antlerGold)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M74 43 Q56 29 55 9 M63 32 L47 25 M59 24 L67 10 M74 43 Q91 29 94 9 M84 34 L102 25 M89 24 L84 10" />
            <path d="M80 43 Q107 29 111 12 M96 34 L112 28" />
          </g>

          {/* Reindeer ears */}
          <path
            d="M48 53 Q29 36 27 47 Q29 59 51 64Z"
            fill="#B97D4C"
          />
          <path
            d="M47 54 L33 48 Q39 59 49 61Z"
            fill="#E8AA91"
          />

          <path
            d="M91 48 Q108 31 115 41 Q117 52 96 59Z"
            fill="#B97D4C"
          />

          {/* Reindeer body */}
          <path
            d="M51 78
               Q69 64 101 69
               Q133 71 151 91
               Q164 109 149 126
               Q132 142 91 135
               Q52 131 35 111
               Q29 93 51 78Z"
            fill="url(#deerCoat)"
          />

          {/* Reindeer chest */}
          <path
            d="M54 82 Q42 96 51 119 Q61 131 75 132
               Q89 118 91 93 Q76 81 54 82Z"
            fill="url(#deerCream)"
          />

          {/* Reindeer neck */}
          <path
            d="M56 91 Q42 75 48 53
               Q56 35 79 38
               Q97 43 96 65
               Q94 86 82 106
               Q66 110 56 91Z"
            fill="url(#deerCoat)"
          />

          <path
            d="M53 62 Q49 84 63 98 Q72 91 77 70
               Q79 53 69 47 Q56 49 53 62Z"
            fill="#F2D4AF"
            opacity=".65"
          />

          {/* Reindeer head */}
          <path
            d="M53 53
               Q48 34 65 25
               Q82 16 97 29
               Q108 39 100 58
               Q94 74 75 73
               Q56 70 53 53Z"
            fill="url(#deerCoat)"
          />

          {/* Muzzle */}
          <path
            d="M57 47 Q39 44 31 57
               Q28 70 45 76
               Q61 81 74 67
               Q75 53 57 47Z"
            fill="url(#deerCream)"
          />

          {/* Nose */}
          <ellipse cx="32" cy="58" rx="6.5" ry="6" fill="#9A4E35" />
          <ellipse cx="30" cy="56" rx="2" ry="1.5" fill="#F5D4BB" />

          {/* Eye */}
          <ellipse cx="79" cy="40" rx="3.5" ry="4.5" fill="#34251D" />
          <circle cx="80" cy="38.5" r="1.3" fill="#FFFFFF" />

          {/* Smile */}
          <path
            d="M47 72 Q55 78 63 71"
            stroke="#8A5739"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Reindeer legs */}
          <g fill="url(#deerCoat)">
            <path d="M48 119 Q42 133 36 148 L33 160 L43 162 L53 146 L65 126Z" />
            <path d="M77 130 L79 150 L76 162 L87 163 L93 151 L92 132Z" />
            <path d="M126 130 Q134 143 139 155 L142 163 L153 162 L151 150 L142 128Z" />
            <path d="M146 118 Q156 131 160 146 L166 155 L176 152 L172 139 L164 119Z" />
          </g>

          {/* Hooves */}
          <g fill="#4B3022">
            <path d="M32 155 L44 156 L44 165 L30 165Z" />
            <path d="M76 157 L88 157 L88 166 L74 166Z" />
            <path d="M140 157 L152 156 L154 165 L141 166Z" />
            <path d="M164 149 L176 147 L179 156 L166 159Z" />
          </g>

          {/* Tail */}
          <path
            d="M149 88 Q164 76 169 87 Q170 97 155 99Z"
            fill="#EBD5B6"
          />

          {/* Reindeer harness */}
          <path
            d="M48 75 Q78 91 114 87 Q136 86 148 99"
            stroke="#873C2A"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M48 75 Q78 91 114 87 Q136 86 148 99"
            stroke="url(#goldTrim)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          <path
            d="M108 87 Q111 107 126 130"
            stroke="#873C2A"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Small harness bells */}
          <g fill="url(#goldTrim)" stroke="#A87537" strokeWidth=".7">
            <circle cx="79" cy="88" r="3.5" />
            <circle cx="112" cy="88" r="3.5" />
            <circle cx="127" cy="96" r="3.5" />
          </g>

          {/* Reins */}
          <g
            stroke="#59402F"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M107 67 Q196 80 275 85" />
            <path d="M110 73 Q200 92 275 92" />
          </g>

          {/* Sleigh runner */}
          <path
            d="M228 145 Q285 170 376 160 Q397 157 410 146
               Q416 140 411 136 Q406 132 401 140
               Q390 150 373 151 Q288 161 239 136"
            stroke="#704622"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M240 143 Q315 165 384 153"
            stroke="url(#goldTrim)"
            strokeWidth="1.8"
          />

          {/* Sleigh body */}
          <path
            d="M223 86
               Q278 102 344 86
               Q383 77 405 91
               L394 134
               Q386 158 355 159
               L269 153
               Q242 149 230 128Z"
            fill="url(#sleighRed)"
            stroke="#9D4D35"
            strokeWidth="1.5"
          />

          {/* Sleigh gold rim */}
          <path
            d="M219 85 Q280 100 344 83 Q385 75 408 89"
            stroke="url(#goldTrim)"
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Sleigh details */}
          <path
            d="M242 117 Q300 134 382 111"
            stroke="#E8C48C"
            strokeWidth="1.5"
            opacity=".85"
          />

          {/* Sleigh snowflakes */}
          <g
            stroke="#F3D9A9"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M276 116 V132 M269 124 H283 M271 119 L281 129 M281 119 L271 129" />
            <path d="M329 111 V127 M322 119 H336 M324 114 L334 124 M334 114 L324 124" />
            <path d="M371 108 V121 M365 114 H377 M367 110 L375 118 M375 110 L367 118" />
          </g>

          {/* Sleigh front curl */}
          <path
            d="M223 87 Q206 67 198 79 Q193 89 208 95"
            stroke="url(#goldTrim)"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {/* Sleigh gifts */}
          <g>
            <rect x="354" y="52" width="27" height="28" rx="2" fill="#315B4B" />
            <path d="M367 52 V80 M354 65 H381" stroke="#E7C17A" strokeWidth="3" />
            <path
              d="M367 52 Q352 40 359 39 Q367 38 367 52
                 Q377 38 382 42 Q385 49 367 52"
              fill="#D9B16D"
            />
            <rect x="382" y="65" width="20" height="20" rx="2" fill="#A82A32" />
            <path d="M392 65 V85 M382 75 H402" stroke="#E9C27E" strokeWidth="2.5" />
          </g>

          {/* Santa body */}
          <path
            d="M292 62 Q310 44 337 56
               Q357 65 352 105
               L341 124 Q311 131 286 111
               Q277 91 292 62Z"
            fill="url(#santaCoat)"
          />

          {/* Santa coat trim */}
          <path
            d="M288 106 Q316 119 348 108"
            stroke="#FFF1DF"
            strokeWidth="7"
            strokeLinecap="round"
          />

          <path
            d="M320 58 L316 110"
            stroke="#F5E7D6"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Santa belt */}
          <path
            d="M289 91 Q317 102 350 91"
            stroke="#352A24"
            strokeWidth="5"
          />
          <rect x="316" y="93" width="10" height="9" rx="1" fill="url(#goldTrim)" />

          {/* Santa arm holding reins */}
          <path
            d="M292 66 Q280 60 273 78"
            stroke="url(#santaCoat)"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M269 72 Q260 72 261 82 Q263 91 275 88 Q282 82 276 74Z"
            fill="#F0C19B"
          />

          {/* Santa waving arm */}
          <path
            d="M347 72 Q363 65 371 80"
            stroke="url(#santaCoat)"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M368 79 Q366 69 374 67 Q380 66 380 73
               Q388 65 393 72 Q397 79 387 84
               Q376 91 368 84Z"
            fill="#F0C19B"
          />

          {/* Santa face */}
          <ellipse cx="322" cy="43" rx="23" ry="25" fill="#F0C19B" />

          {/* Santa ears */}
          <circle cx="299" cy="45" r="5" fill="#E8AD88" />
          <circle cx="345" cy="45" r="5" fill="#E8AD88" />

          {/* Santa eyes */}
          <ellipse cx="314" cy="41" rx="2.5" ry="3.5" fill="#392820" />
          <ellipse cx="330" cy="41" rx="2.5" ry="3.5" fill="#392820" />
          <circle cx="315" cy="40" r=".8" fill="#FFFFFF" />
          <circle cx="331" cy="40" r=".8" fill="#FFFFFF" />

          {/* Santa nose */}
          <ellipse cx="322" cy="49" rx="4" ry="3.5" fill="#D98D6C" />

          {/* Santa moustache */}
          <path
            d="M322 52 Q312 45 307 52 Q304 60 316 59
               Q320 58 322 55 Q328 60 337 57
               Q341 50 334 48 Q328 47 322 52Z"
            fill="#FFFFFF"
          />

          {/* Santa beard */}
          <path
            d="M303 56 Q299 68 309 77
               Q320 86 333 76 Q344 68 340 55
               Q333 62 322 61 Q311 63 303 56Z"
            fill="#FFF8EE"
          />

          {/* Santa hat */}
          <path
            d="M299 29 Q302 3 326 6
               Q350 8 352 33
               Q330 21 299 37Z"
            fill="#C92D35"
          />
          <path
            d="M299 32 Q325 22 351 34"
            stroke="#FFF7ED"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="352" cy="31" r="7" fill="#FFF7ED" />

          {/* Santa boots */}
          <path
            d="M304 111 L299 130 Q297 136 307 136
               L322 130 L324 121"
            fill="#382921"
          />
          <path
            d="M331 116 L335 132 Q340 137 349 132
               L354 125"
            fill="#382921"
          />

          {/* Small festive sparkles */}
          <g fill="#EBD2A3">
            <circle cx="184" cy="53" r="1.8" />
            <circle cx="209" cy="116" r="1.5" />
            <circle cx="419" cy="55" r="2" />
            <circle cx="177" cy="144" r="1.5" />
          </g>
        </svg>
      </SantaScene>
    </Banner>
  );
};

export default ChristmasGreeting;

/* Animations */

const snowfall = keyframes`
  0% {
    transform: translate3d(0, -12px, 0);
    opacity: 0;
  }
  15% { opacity: .8; }
  85% { opacity: .65; }
  100% {
    transform: translate3d(13px, 155px, 0);
    opacity: 0;
  }
`;

const twinkle = keyframes`
  0%, 100% { opacity: .35; transform: scale(.8); }
  50% { opacity: 1; transform: scale(1.15); }
`;

const sleighFloat = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
`;

/* Banner */

const Banner = styled.section`
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;

  width: 100%;
  height: 145px;
  padding: 12px 24px;
  margin: 18px 0;

  overflow: hidden;
  border-radius: 4px;

  background: linear-gradient(
    115deg,
    #102a36 0%,
    #19414c 52%,
    #102b38 100%
  );

  color: #fffaf0;

  @media (max-width: 500px) {
    height: 138px;
    padding: 10px 12px;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
      transition: none !important;
    }
  }
`;

/* Background */

const Background = styled.div`
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
`;

const Moon = styled.div`
  position: absolute;
  top: 13px;
  right: 34%;

  width: 23px;
  height: 23px;
  border-radius: 50%;

  background: #e8d4a9;
  box-shadow: 0 0 24px #e8d4a955;
  opacity: .8;

  &::after {
    content: "";
    position: absolute;
    top: -4px;
    left: 7px;
    width: 23px;
    height: 23px;
    border-radius: 50%;
    background: #173c48;
  }

  @media (max-width: 500px) {
    right: 32%;
    width: 17px;
    height: 17px;
  }
`;

const Star = styled.span`
  position: absolute;
  top: ${({ $top }) => $top};
  left: ${({ $left }) => $left || "auto"};
  right: ${({ $right }) => $right || "auto"};

  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #f0d7a8;
  box-shadow: 0 0 8px #f0d7a8;

  animation: ${twinkle} 2.5s ease-in-out infinite;
`;

const Snowflake = styled.div`
  position: absolute;
  top: -12px;
  left: ${({ $index }) => (($index * 37 + 5) % 100)}%;

  width: ${({ $index }) => 2 + ($index % 3)}px;
  height: ${({ $index }) => 2 + ($index % 3)}px;

  opacity: 0;

  span {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 4px #fff8;
  }

  animation: ${snowfall}
    ${({ $index }) => 4 + ($index % 5)}s linear
    ${({ $index }) => -($index % 7)}s infinite;
`;

const DistantVillage = styled.div`
  position: absolute;
  bottom: 0;
  left: 2%;

  display: flex;
  align-items: flex-end;
  gap: 5px;

  opacity: .25;
`;

const House = styled.div`
  position: relative;
  width: 22px;
  height: ${({ $height }) => $height};
  background: #071d28;

  clip-path: polygon(0 28%, 50% 0, 100% 28%, 100% 100%, 0 100%);

  &::after {
    content: "";
    position: absolute;
    bottom: 5px;
    left: 8px;
    width: 5px;
    height: 8px;
    background: #e7c68e;
    box-shadow: 8px 0 #e7c68e;
  }
`;

const PineTree = styled.div`
  width: 19px;
  height: ${({ $height }) => $height};
  background: #071d28;

  clip-path: polygon(
    50% 0,
    100% 75%,
    72% 75%,
    100% 100%,
    0 100%,
    28% 75%,
    0 75%
  );
`;

const SnowGround = styled.div`
  position: absolute;
  bottom: -48px;
  left: -5%;
  width: 110%;
  height: 70px;
  background: #e8eee8;
  border-radius: 50% 50% 0 0;
  opacity: .1;
`;

/* Greeting */

const Message = styled.div`
  position: relative;
  z-index: 2;

  width: 64%;
  max-width: 460px;
  min-width: 0;
  text-align: left;

  @media (max-width: 500px) {
    width: 67%;
  }
`;

const Eyebrow = styled.div`
  margin-bottom: 5px;
  color: #e5c695;
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 2px;

  @media (max-width: 500px) {
    font-size: 6.5px;
    letter-spacing: 1px;
  }
`;

const Title = styled.h2`
  margin: 0;
  color: #fff7e9;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(22px, 3vw, 33px);
  font-weight: 400;
  line-height: 1.12;

  @media (max-width: 360px) {
    font-size: 20px;
  }
`;

const Subtitle = styled.p`
  margin: 5px 0 0;
  color: #e0e3df;
  font-size: 10px;
  line-height: 1.4;

  @media (max-width: 500px) {
    font-size: 8px;
  }
`;

/* Offer */

const Offer = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  max-width: 100%;
  margin-top: 8px;
  padding: 5px 8px;

  border: 1px solid #b99b6c99;
  border-radius: 2px;
  background: rgba(224, 193, 142, .09);
  color: #f0d6a8;
  white-space: nowrap;

  @media (max-width: 500px) {
    gap: 4px;
    margin-top: 7px;
    padding: 4px 5px;
  }

  @media (max-width: 360px) {
    gap: 3px;
    padding: 4px;
  }
`;

const OfferText = styled.span`
  font-size: 8px;
  font-weight: 600;
  letter-spacing: .8px;

  @media (max-width: 500px) {
    font-size: 6.5px;
    letter-spacing: .2px;
  }
`;

const OfferSeparator = styled.span`
  width: 1px;
  height: 11px;
  background: #b99b6c;

  @media (max-width: 500px) {
    height: 9px;
  }
`;

const Discount = styled.span`
  color: #fff1d2;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .4px;

  @media (max-width: 500px) {
    font-size: 9px;
  }
`;

const SecondItem = styled.span`
  color: #e8c99a;
  font-size: 7px;
  letter-spacing: .4px;

  @media (max-width: 500px) {
    font-size: 5.5px;
    letter-spacing: 0;
  }

  @media (max-width: 360px) {
    display: none;
  }
`;

/* Santa illustration */

const SantaScene = styled.div`
  position: relative;
  z-index: 2;

  flex: 0 0 39%;
  max-width: 360px;
  align-self: flex-end;

  margin: 0 -7px -17px 0;

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  animation: ${sleighFloat} 3.5s ease-in-out infinite;

  @media (max-width: 500px) {
    flex-basis: 35%;
    margin: 0 -8px -12px 0;
  }
`;
