
import React, { useEffect, useState } from "react";
import styled from "styled-components";
import {
  MdArrowBack,
  MdEdit,
  MdSend,
  MdRefresh,
  MdEmail,
  MdPeople,
  MdCheckCircle,
  MdError,
  MdCalendarToday,
} from "react-icons/md";

import {
  getEmailCampaignDetails,
  getEmailCampaignStats,
  sendEmailCampaign,
} from "../../../Services/emailMarketingService"

const CampaignDetails = ({
  campaignId,
  onBack,
  onEdit,
  onSent,
}) => {
  const [campaign, setCampaign] = useState(null);
  const [stats, setStats] = useState(null);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // -------------------------------------
  // LOAD CAMPAIGN AND STATISTICS
  // -------------------------------------

  const loadCampaign = async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [campaignData, statsData] = await Promise.all([
        getEmailCampaignDetails(campaignId),
        getEmailCampaignStats(campaignId),
      ]);

      setCampaign(campaignData);
      setStats(statsData);
    } catch (err) {
      console.error("Campaign details error:", err);

      setError(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        "Unable to load campaign details."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (campaignId) {
      loadCampaign();
    }
  }, [campaignId]);

  // -------------------------------------
  // SEND CAMPAIGN
  // -------------------------------------

  const handleSendCampaign = async () => {
    if (!campaign || campaign.status !== "draft") {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to send this campaign? It will be emailed to all active subscribers who have given marketing consent."
    );

    if (!confirmed) return;

    try {
      setSending(true);
      setError("");
      setSuccess("");

      const response = await sendEmailCampaign(campaignId);

      setSuccess(
        response?.message ||
        "Campaign sending request completed."
      );

      await loadCampaign(true);

      if (onSent) {
        onSent(response);
      }
    } catch (err) {
      console.error("Campaign sending error:", err);

      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to send campaign."
      );

      await loadCampaign(true);
    } finally {
      setSending(false);
    }
  };

  // -------------------------------------
  // HELPERS
  // -------------------------------------

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleString();
  };

  const getStatusClass = (status) => {
    if (status === "sent") return "sent";
    if (status === "failed") return "failed";
    if (status === "sending") return "sending";
    return "draft";
  };

  // -------------------------------------
  // LOADING
  // -------------------------------------

  if (loading) {
    return (
      <Page>
        <LoadingState>
          Loading campaign details...
        </LoadingState>
      </Page>
    );
  }

  // -------------------------------------
  // ERROR
  // -------------------------------------

  if (error && !campaign) {
    return (
      <Page>
        <BackButton onClick={onBack}>
          <MdArrowBack />
          Back to campaigns
        </BackButton>

        <Message $error>{error}</Message>

        <PrimaryButton onClick={() => loadCampaign()}>
          <MdRefresh />
          Try again
        </PrimaryButton>
      </Page>
    );
  }

  if (!campaign) return null;

  const isDraft = campaign.status === "draft";

  const totalRecipients =
    stats?.total_recipients ??
    campaign.total_recipients ??
    0;

  const successfulSends =
    stats?.successful_sends ??
    campaign.successful_sends ??
    0;

  const failedSends =
    stats?.failed_sends ??
    campaign.failed_sends ??
    0;

  // -------------------------------------
  // MAIN
  // -------------------------------------

  return (
    <Page>
      {/* HEADER */}

      <Header>
        <div>
          <BackButton onClick={onBack}>
            <MdArrowBack />
            Back to campaigns
          </BackButton>

          <Title>Campaign details</Title>

          <Subtitle>
            View campaign information and delivery performance.
          </Subtitle>
        </div>

        <HeaderActions>
          <RefreshButton
            onClick={() => loadCampaign(true)}
            disabled={refreshing || sending}
          >
            <MdRefresh />
            {refreshing ? "Refreshing..." : "Refresh"}
          </RefreshButton>

          {isDraft && (
            <>
              <EditButton
                onClick={() => onEdit?.(campaignId)}
              >
                <MdEdit />
                Edit draft
              </EditButton>

              <SendButton
                onClick={handleSendCampaign}
                disabled={sending}
              >
                <MdSend />
                {sending ? "Sending..." : "Send campaign"}
              </SendButton>
            </>
          )}
        </HeaderActions>
      </Header>

      {/* FEEDBACK */}

      {error && <Message $error>{error}</Message>}

      {success && <Message $success>{success}</Message>}

      {/* CAMPAIGN INFORMATION */}

      <MainCard>
        <CampaignTop>
          <div>
            <Status $status={getStatusClass(campaign.status)}>
              {campaign.status}
            </Status>

            <CampaignSubject>
              {campaign.subject}
            </CampaignSubject>

            <CampaignDate>
              <MdCalendarToday />
              Created {formatDate(campaign.created_at)}
            </CampaignDate>

            {campaign.sent_at && (
              <CampaignDate>
                <MdSend />
                Sent {formatDate(campaign.sent_at)}
              </CampaignDate>
            )}
          </div>

          <EmailIcon>
            <MdEmail />
          </EmailIcon>
        </CampaignTop>

        <Divider />

        {/* STATISTICS */}

        <StatsGrid>
          <StatCard>
            <StatIcon>
              <MdPeople />
            </StatIcon>

            <StatLabel>Total recipients</StatLabel>

            <StatValue>{totalRecipients}</StatValue>
          </StatCard>

          <StatCard>
            <StatIcon $success>
              <MdCheckCircle />
            </StatIcon>

            <StatLabel>Successful sends</StatLabel>

            <StatValue>{successfulSends}</StatValue>
          </StatCard>

          <StatCard>
            <StatIcon $error>
              <MdError />
            </StatIcon>

            <StatLabel>Failed sends</StatLabel>

            <StatValue>{failedSends}</StatValue>
          </StatCard>
        </StatsGrid>

        {/* EMAIL CONTENT */}

        <ContentSection>
          <SectionTitle>Email content</SectionTitle>

          <EmailContent>
            {campaign.content || "No email content available."}
          </EmailContent>
        </ContentSection>

        {/* FOOTER */}

        {isDraft && (
          <DraftNotice>
            <MdEmail />

            <span>
              This campaign is saved as a draft. You can edit it
              before sending.
            </span>
          </DraftNotice>
        )}

        {campaign.status === "sent" && (
          <SentNotice>
            <MdCheckCircle />

            <span>
              This campaign has been sent.
            </span>
          </SentNotice>
        )}

        {campaign.status === "failed" && (
          <FailedNotice>
            <MdError />

            <span>
              This campaign has a failed status. Check its email
              logs for delivery errors.
            </span>
          </FailedNotice>
        )}
      </MainCard>
    </Page>
  );
};

export default CampaignDetails;

// =====================================
// STYLES
// =====================================

const Page = styled.div`
  padding: 30px 40px;
  min-width: 0;
  color: #1d1c1a;

  @media (max-width: 600px) {
    padding: 20px 15px;
  }
`;

const Header = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 25px;

  @media (max-width: 850px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0;
  margin-bottom: 17px;
  border: none;
  background: transparent;
  color: #8d7655;
  font-size: 12px;
  cursor: pointer;

  &:hover {
    color: #1d1c1a;
  }

  svg {
    font-size: 17px;
  }
`;

const Title = styled.h1`
  margin: 0 0 7px;
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 31px;
  font-weight: 500;
`;

const Subtitle = styled.p`
  margin: 0;
  color: #99938a;
  font-size: 12px;
  line-height: 1.6;
`;

const HeaderActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 9px;

  @media (max-width: 450px) {
    width: 100%;

    button {
      flex: 1;
      justify-content: center;
    }
  }
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 11px 15px;
  border-radius: 5px;
  font-size: 11px;
  cursor: pointer;
  transition: 0.2s;

  svg {
    font-size: 16px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

const RefreshButton = styled(ActionButton)`
  border: 1px solid #ded9d0;
  background: #fff;
  color: #625e57;

  &:hover:not(:disabled) {
    background: #f7f5f0;
  }
`;

const EditButton = styled(ActionButton)`
  border: 1px solid #ded9d0;
  background: #fff;
  color: #1d1c1a;

  &:hover {
    background: #f7f5f0;
  }
`;

const PrimaryButton = styled(ActionButton)`
  border: none;
  background: #1d1c1a;
  color: #fff;
`;

const SendButton = styled(ActionButton)`
  border: none;
  background: #1d1c1a;
  color: #fff;

  &:hover:not(:disabled) {
    background: #393630;
  }
`;

const MainCard = styled.div`
  padding: 30px;
  border: 1px solid #eae7df;
  border-radius: 8px;
  background: #fff;

  @media (max-width: 600px) {
    padding: 20px 15px;
  }
`;

const CampaignTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
`;

const Status = styled.span`
  display: inline-block;
  padding: 6px 11px;
  border-radius: 20px;
  background: ${({ $status }) =>
    $status === "sent"
      ? "#e8f4eb"
      : $status === "failed"
        ? "#fbeaea"
        : $status === "sending"
          ? "#fdf2df"
          : "#f0eee9"};
  color: ${({ $status }) =>
    $status === "sent"
      ? "#347548"
      : $status === "failed"
        ? "#a33a3a"
        : $status === "sending"
          ? "#98702c"
          : "#777169"};
  font-size: 10px;
  text-transform: capitalize;
`;

const CampaignSubject = styled.h2`
  margin: 16px 0 12px;
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 28px;
  font-weight: 500;
  overflow-wrap: anywhere;
`;

const CampaignDate = styled.p`
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 7px 0;
  color: #99938a;
  font-size: 11px;

  svg {
    font-size: 14px;
  }
`;

const EmailIcon = styled.div`
  display: grid;
  place-items: center;
  width: 55px;
  height: 55px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #f7f5f0;
  color: #b39a76;
  font-size: 25px;

  @media (max-width: 450px) {
    display: none;
  }
`;

const Divider = styled.div`
  height: 1px;
  background: #eae7df;
  margin: 25px 0;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled.div`
  min-width: 0;
  padding: 19px;
  border: 1px solid #eae7df;
  border-radius: 6px;
  background: #fff;
`;

const StatIcon = styled.div`
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  margin-bottom: 14px;
  border-radius: 50%;
  background: ${({ $success, $error }) =>
    $success ? "#e8f4eb" : $error ? "#fbeaea" : "#f0eee9"};
  color: ${({ $success, $error }) =>
    $success ? "#347548" : $error ? "#a33a3a" : "#8d7655"};
  font-size: 18px;
`;

const StatLabel = styled.p`
  margin: 0 0 7px;
  color: #99938a;
  font-size: 11px;
`;

const StatValue = styled.div`
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 28px;
  font-weight: 600;
  color: #1d1c1a;
`;

const ContentSection = styled.section`
  margin-top: 30px;
`;

const SectionTitle = styled.h3`
  margin: 0 0 14px;
  font-size: 13px;
  font-weight: 600;
`;

const EmailContent = styled.div`
  padding: 20px;
  border: 1px solid #eae7df;
  border-radius: 6px;
  background: #faf9f6;
  color: #393630;
  font-size: 12px;
  line-height: 1.8;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 550px;
  overflow-y: auto;
`;

const Notice = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 22px;
  padding: 14px;
  border-radius: 5px;
  font-size: 11px;
  line-height: 1.6;

  svg {
    flex-shrink: 0;
    font-size: 17px;
  }
`;

const DraftNotice = styled(Notice)`
  background: #f7f5f0;
  color: #76664e;
`;

const SentNotice = styled(Notice)`
  background: #eaf4ec;
  color: #347548;
`;

const FailedNotice = styled(Notice)`
  background: #fff5f5;
  color: #a33a3a;
`;

const Message = styled.div`
  margin-bottom: 18px;
  padding: 13px 15px;
  border-radius: 5px;
  background: ${({ $success }) =>
    $success ? "#eaf4ec" : "#fff5f5"};
  border: 1px solid ${({ $success }) =>
    $success ? "#cfe5d3" : "#e8caca"};
  color: ${({ $success }) =>
    $success ? "#347548" : "#a33a3a"};
  font-size: 12px;
`;

const LoadingState = styled.div`
  padding: 60px 20px;
  text-align: center;
  color: #99938a;
  font-size: 13px;
`;
