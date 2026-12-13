
import React, { useEffect, useState } from "react";
import styled from "styled-components";
import {
  MdPeople,
  MdEmail,
  MdCheckCircle,
  MdError,
  MdTrendingUp,
  MdRefresh,
} from "react-icons/md";

import { getEmailMarketingStats } from "../../../Services/emailMarketingService";

const MarketingOverview = () => {
  const [stats, setStats] = useState({
    total_subscribers: 0,
    campaigns_sent: 0,
    successful_emails: 0,
    failed_emails: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getEmailMarketingStats();

      setStats({
        total_subscribers: data.total_subscribers || 0,
        campaigns_sent: data.campaigns_sent || 0,
        successful_emails: data.successful_emails || 0,
        failed_emails: data.failed_emails || 0,
      });
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to load marketing statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const totalEmails =
    stats.successful_emails + stats.failed_emails;

  const successRate =
    totalEmails > 0
      ? ((stats.successful_emails / totalEmails) * 100).toFixed(1)
      : "0.0";

  const cards = [
    {
      title: "Total Subscribers",
      value: stats.total_subscribers,
      icon: <MdPeople />,
      description: "Active marketing subscribers",
    },
    {
      title: "Campaigns Sent",
      value: stats.campaigns_sent,
      icon: <MdEmail />,
      description: "Successfully processed campaigns",
    },
    {
      title: "Successful Emails",
      value: stats.successful_emails,
      icon: <MdCheckCircle />,
      description: "Emails delivered successfully",
    },
    {
      title: "Failed Emails",
      value: stats.failed_emails,
      icon: <MdError />,
      description: "Emails that failed to send",
    },
  ];

  return (
    <Container>
      <Header>
        <div>
          <Title>Marketing Overview</Title>
          <Description>
            Monitor your email marketing performance and delivery activity.
          </Description>
        </div>

        <RefreshButton onClick={fetchStats} disabled={loading}>
          <MdRefresh />
          Refresh
        </RefreshButton>
      </Header>

      {error && <ErrorMessage>{error}</ErrorMessage>}

      <StatsGrid>
        {cards.map((card) => (
          <StatCard key={card.title}>
            <CardTop>
              <IconWrapper>{card.icon}</IconWrapper>
              <CardValue>
                {loading ? "—" : card.value.toLocaleString()}
              </CardValue>
            </CardTop>

            <CardTitle>{card.title}</CardTitle>
            <CardDescription>{card.description}</CardDescription>
          </StatCard>
        ))}
      </StatsGrid>

      <PerformanceCard>
        <PerformanceHeader>
          <div>
            <PerformanceTitle>
              <MdTrendingUp />
              Email Delivery Performance
            </PerformanceTitle>
            <PerformanceDescription>
              Successful emails compared with total attempted emails.
            </PerformanceDescription>
          </div>

          <Percentage>
            {loading ? "—" : `${successRate}%`}
          </Percentage>
        </PerformanceHeader>

        <ProgressBackground>
          <ProgressBar
            style={{
              width: loading ? "0%" : `${successRate}%`,
            }}
          />
        </ProgressBackground>

        <PerformanceFooter>
          <span>
            {stats.successful_emails.toLocaleString()} successful
          </span>
          <span>
            {totalEmails.toLocaleString()} total emails
          </span>
        </PerformanceFooter>
      </PerformanceCard>
    </Container>
  );
};

export default MarketingOverview;

const Container = styled.div`
  width: 100%;
  color: #1d1c1a;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 25px;

  @media (max-width: 600px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const Title = styled.h2`
  margin: 0 0 7px;
  font-size: 23px;
  font-weight: 600;
`;

const Description = styled.p`
  margin: 0;
  color: #77736c;
  font-size: 13px;
`;

const RefreshButton = styled.button`
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 10px 15px;
  border: 1px solid #ded4c4;
  border-radius: 7px;
  background: #fff;
  color: #1d1c1a;
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    background: #f7f5f0;
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 15px;

  @media (max-width: 1000px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 550px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled.div`
  padding: 20px;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 9px;
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
`;

const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 9px;
  background: #f7f5f0;
  color: #b39a76;
  font-size: 23px;
`;

const CardValue = styled.div`
  font-size: 27px;
  font-weight: 600;
  color: #1d1c1a;
`;

const CardTitle = styled.h3`
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 600;
`;

const CardDescription = styled.p`
  margin: 0;
  font-size: 12px;
  color: #77736c;
`;

const PerformanceCard = styled.div`
  margin-top: 22px;
  padding: 23px;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 9px;
`;

const PerformanceHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 22px;
`;

const PerformanceTitle = styled.h3`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 7px;
  font-size: 15px;

  svg {
    color: #b39a76;
    font-size: 20px;
  }
`;

const PerformanceDescription = styled.p`
  margin: 0;
  color: #77736c;
  font-size: 12px;
`;

const Percentage = styled.div`
  font-size: 25px;
  font-weight: 600;
  color: #23845b;
`;

const ProgressBackground = styled.div`
  height: 9px;
  overflow: hidden;
  border-radius: 20px;
  background: #eae7df;
`;

const ProgressBar = styled.div`
  height: 100%;
  border-radius: 20px;
  background: #23845b;
  transition: width 0.4s ease;
`;

const PerformanceFooter = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 12px;
  color: #77736c;
  font-size: 12px;
`;

const ErrorMessage = styled.div`
  margin-bottom: 18px;
  padding: 12px 15px;
  border-radius: 7px;
  background: #fff0ef;
  color: #c0392b;
  font-size: 13px;
`;
