
import React, { useEffect, useState } from "react";
import styled, { keyframes } from "styled-components";
import { useTranslation } from "react-i18next";

// =========================================================
// OFFER CONFIGURATION
// =========================================================

const OFFER_DEADLINE = new Date(
  "2026-12-15T23:59:59+01:00"
).getTime();

const Countdown = () => {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const updateCountdown = () => {
      const difference = OFFER_DEADLINE - Date.now();

      if (difference <= 0) {
        setTimeLeft(null);
        setExpired(true);
        return;
      }

      setExpired(false);

      setTimeLeft({
        days: Math.floor(difference / 86400000),
        hours: Math.floor((difference / 3600000) % 24),
        minutes: Math.floor((difference / 60000) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      });
    };

    updateCountdown();

    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, []);

  if (expired) {
    return (
      <Banner>
        <ExpiredMessage>
          {t("countdownSection.offerExpired")}
        </ExpiredMessage>
      </Banner>
    );
  }

  if (!timeLeft) return null;

  const format = (value) => String(value).padStart(2, "0");

  const units = [
    { value: timeLeft.days, label: "days" },
    { value: timeLeft.hours, label: "hours" },
    { value: timeLeft.minutes, label: "minutes" },
    { value: timeLeft.seconds, label: "seconds" },
  ];

  return (
    <Banner
      role="timer"
      aria-label={t("countdownSection.ariaLabel")}
      aria-live="off"
    >
      <TopLine>
        <OfferLabel>
          <AccentDot />
          <span>
            {t("countdownSection.limitedTimeOffer")}
          </span>
        </OfferLabel>

        <BrandMark>ENOUZA</BrandMark>
      </TopLine>

      <MainContent>
        <OfferInfo>
          <Heading>
            {t("countdownSection.specialOffer")}
          </Heading>

          <LastChance>
            {t("countdownSection.ariaLabel")}
          </LastChance>
        </OfferInfo>

        <TimerGrid>
          {units.map((unit) => (
            <TimerBox key={unit.label}>
              <Number>{format(unit.value)}</Number>

              <UnitLabel>
                {t(`countdownSection.${unit.label}`)}
              </UnitLabel>
            </TimerBox>
          ))}
        </TimerGrid>
      </MainContent>
    </Banner>
  );
};

export default Countdown;

// =========================================================
// ANIMATIONS
// =========================================================

const softPulse = keyframes`
  0%, 100% {
    opacity: 1;
  }

  50% {
    opacity: 0.4;
  }
`;

// =========================================================
// BANNER
// =========================================================

const Banner = styled.section`
  width: 100%;
  max-width: 650px;
  min-width: 0;
  margin: 11px auto;
  padding: 11px 13px;
  box-sizing: border-box;
  overflow: hidden;

  background: #F7F5F0;
  border: 1px solid #DED4C4;
  border-radius: 6px;

  color: #1D1C1A;
  font-family: inherit;

  @media (max-width: 480px) {
    padding: 9px 10px;
    margin: 9px auto;
  }

  @media (max-width: 360px) {
    padding: 8px;
    margin: 8px auto;
  }
`;

// =========================================================
// TOP LINE
// =========================================================

const TopLine = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  margin-bottom: 9px;

  @media (max-width: 480px) {
    margin-bottom: 7px;
  }
`;

const OfferLabel = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;

  color: #806947;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1px;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (max-width: 480px) {
    gap: 5px;
    font-size: 8px;
    letter-spacing: 0.6px;
  }

  @media (max-width: 360px) {
    font-size: 7px;
    letter-spacing: 0.4px;
  }
`;

const AccentDot = styled.span`
  width: 6px;
  height: 6px;
  flex: 0 0 6px;
  border-radius: 50%;
  background: #B39A76;

  animation: ${softPulse} 2s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const BrandMark = styled.span`
  flex-shrink: 0;

  color: #A18A6B;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 1.5px;
  white-space: nowrap;

  @media (max-width: 360px) {
    font-size: 7px;
    letter-spacing: 1px;
  }
`;

// =========================================================
// MAIN CONTENT
// =========================================================

const MainContent = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.7fr);
  align-items: center;
  gap: 10px;
  min-width: 0;

  @media (max-width: 480px) {
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.8fr);
    gap: 7px;
  }

  @media (max-width: 360px) {
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.9fr);
    gap: 5px;
  }
`;

const OfferInfo = styled.div`
  min-width: 0;
  overflow: hidden;
`;

const Heading = styled.h2`
  margin: 0;
  overflow: hidden;

  color: #1D1C1A;
  font-size: clamp(13px, 2.4vw, 18px);
  font-weight: 700;
  letter-spacing: 0.5px;
  line-height: 1.15;

  white-space: nowrap;
  text-overflow: ellipsis;

  @media (max-width: 480px) {
    font-size: clamp(11px, 3.5vw, 14px);
    letter-spacing: 0.1px;
  }

  @media (max-width: 360px) {
    font-size: 11px;
    letter-spacing: 0;
  }
`;

const LastChance = styled.div`
  margin-top: 5px;
  overflow: hidden;

  color: #967D5B;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.8px;
  line-height: 1.2;
  text-transform: uppercase;

  white-space: nowrap;
  text-overflow: ellipsis;

  @media (max-width: 480px) {
    margin-top: 4px;
    font-size: 7px;
    letter-spacing: 0.4px;
  }

  @media (max-width: 360px) {
    font-size: 6.5px;
    letter-spacing: 0;
  }
`;

// =========================================================
// COUNTDOWN
// =========================================================

const TimerGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
  min-width: 0;
  direction: ltr;

  @media (max-width: 480px) {
    gap: 4px;
  }

  @media (max-width: 360px) {
    gap: 3px;
  }
`;

const TimerBox = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;

  min-width: 0;
  padding: 7px 2px 6px;
  box-sizing: border-box;

  background: #EAE4DA;
  border: 1px solid #DED4C4;
  border-radius: 4px;

  @media (max-width: 480px) {
    gap: 3px;
    padding: 7px 1px 6px;
  }

  @media (max-width: 360px) {
    padding: 6px 0 5px;
  }
`;

const Number = styled.span`
  color: #1D1C1A;
  font-size: 19px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;

  white-space: nowrap;

  @media (max-width: 480px) {
    font-size: clamp(15px, 4.8vw, 19px);
  }

  @media (max-width: 360px) {
    font-size: 15px;
  }
`;

const UnitLabel = styled.span`
  display: block;
  max-width: 100%;
  overflow: hidden;

  color: #806947;
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 0.3px;
  line-height: 1;

  white-space: nowrap;
  text-overflow: clip;

  @media (max-width: 480px) {
    font-size: 7px;
    letter-spacing: 0;
  }

  @media (max-width: 360px) {
    font-size: 6px;
  }
`;

const ExpiredMessage = styled.p`
  margin: 0;
  padding: 4px 0;

  color: #806947;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
`;
