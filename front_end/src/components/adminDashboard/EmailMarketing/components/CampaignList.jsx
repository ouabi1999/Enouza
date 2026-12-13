
import React from "react";
import styled from "styled-components";
import { MdEmail, MdAdd, MdRefresh } from "react-icons/md";

const CampaignList = ({
  campaigns = [],
  loading = false,
  error = "",
  onSelect,
  onCreate,
  onRefresh,
}) => {
  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString();
  };

  return (
    <CampaignsContent>
      <CampaignsHeader>
        <div>
          <h2>Your campaigns</h2>
          <p>Manage and track your marketing emails.</p>
        </div>

        <HeaderActions>
          <CampaignCount>
            {campaigns.length} campaigns
          </CampaignCount>

          {onRefresh && (
            <RefreshButton
              type="button"
              onClick={onRefresh}
              title="Refresh campaigns"
            >
              <MdRefresh />
            </RefreshButton>
          )}

          {onCreate && (
            <CreateButton type="button" onClick={onCreate}>
              <MdAdd />
              Create campaign
            </CreateButton>
          )}
        </HeaderActions>
      </CampaignsHeader>

      {loading ? (
        <CampaignMessage>
          Loading campaigns...
        </CampaignMessage>
      ) : error ? (
        <CampaignMessage>
          <p>{error}</p>

          {onRefresh && (
            <TextButton onClick={onRefresh}>
              Try again
            </TextButton>
          )}
        </CampaignMessage>
      ) : campaigns.length === 0 ? (
        <CampaignEmpty>
          <MdEmail />

          <h3>No campaigns yet</h3>

          <p>
            Create your first marketing email campaign.
          </p>

          {onCreate && (
            <TextButton onClick={onCreate}>
              Create campaign
            </TextButton>
          )}
        </CampaignEmpty>
      ) : (
        <CampaignTable>
          <CampaignTableHeader>
            <span>Campaign</span>
            <span>Status</span>
            <span>Recipients</span>
            <span>Created</span>
          </CampaignTableHeader>

          {campaigns.map((campaign) => (
            <CampaignRow
              key={campaign.id}
              onClick={() => onSelect?.(campaign)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect?.(campaign);
                }
              }}
            >
              <CampaignSubject>
                {campaign.subject}
              </CampaignSubject>

              <CampaignStatus $status={campaign.status}>
                {campaign.status}
              </CampaignStatus>

              <CampaignRecipients>
                {(campaign.total_recipients ?? 0).toLocaleString()}
              </CampaignRecipients>

              <CampaignDate>
                {formatDate(campaign.created_at)}
              </CampaignDate>
            </CampaignRow>
          ))}
        </CampaignTable>
      )}
    </CampaignsContent>
  );
};

export default CampaignList;

// =====================================
// STYLES
// =====================================

const CampaignsContent = styled.div`
  padding: 35px 40px;

  @media (max-width: 600px) {
    padding: 20px 15px;
  }
`;

const CampaignsHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 25px;

  h2 {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 30px;
    font-weight: 500;
    margin: 0 0 6px;
  }

  p {
    color: #99938a;
    font-size: 12px;
    margin: 0;
  }

  @media (max-width: 650px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
`;

const CampaignCount = styled.span`
  color: #777169;
  font-size: 11px;
  white-space: nowrap;
`;

const RefreshButton = styled.button`
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid #ded9d0;
  border-radius: 5px;
  background: #fff;
  color: #625e57;
  cursor: pointer;

  &:hover {
    background: #f7f5f0;
  }

  svg {
    font-size: 18px;
  }
`;

const CreateButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 15px;
  border: none;
  border-radius: 5px;
  background: #1d1c1a;
  color: #fff;
  font-size: 12px;
  cursor: pointer;

  &:hover {
    background: #393630;
  }

  svg {
    font-size: 17px;
  }
`;

const CampaignTable = styled.div`
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 8px;
  overflow-x: auto;
`;

const CampaignTableHeader = styled.div`
  min-width: 650px;
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr;
  gap: 15px;
  padding: 17px 22px;
  background: #faf9f6;
  border-bottom: 1px solid #eae7df;

  span {
    color: #99938a;
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.7px;
  }
`;

const CampaignRow = styled.div`
  min-width: 650px;
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr;
  align-items: center;
  gap: 15px;
  padding: 20px 22px;
  border-bottom: 1px solid #f0eee9;
  cursor: pointer;
  transition: background 0.2s;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: #faf9f6;
  }

  &:focus-visible {
    outline: 2px solid #b39a76;
    outline-offset: -2px;
  }
`;

const CampaignSubject = styled.strong`
  font-size: 12px;
  font-weight: 600;
  color: #1d1c1a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CampaignStatus = styled.span`
  width: fit-content;
  padding: 6px 10px;
  border-radius: 20px;
  font-size: 10px;
  text-transform: capitalize;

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
`;

const CampaignRecipients = styled.span`
  font-size: 12px;
  color: #625e57;
`;

const CampaignDate = styled.span`
  font-size: 11px;
  color: #99938a;
`;

const CampaignMessage = styled.div`
  padding: 35px;
  text-align: center;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 8px;
  color: #777169;
  font-size: 13px;
`;

const CampaignEmpty = styled.div`
  padding: 65px 20px;
  text-align: center;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 8px;

  svg {
    font-size: 38px;
    color: #b39a76;
  }

  h3 {
    font-size: 15px;
    margin: 15px 0 8px;
  }

  p {
    color: #99938a;
    font-size: 12px;
    margin-bottom: 18px;
  }
`;

const TextButton = styled.button`
  border: none;
  background: transparent;
  color: #8d7655;
  font-size: 12px;
  cursor: pointer;
  text-decoration: underline;
`;
