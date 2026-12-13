
import React, { useEffect, useState } from "react";
import styled from "styled-components";
import {
  MdDashboard,
  MdEmail,
  MdPeople,
  MdOutlineMail,
  MdAdd,
} from "react-icons/md";

import { getEmailCampaigns, createEmailCampaign } from "../../Services/emailMarketingService"

import MarketingOverview from "./components/MarketingOverview"
import CampaignList from "./components/CampaignList";
import SubscriberList from "./components/SubscriberList";
import EmailLogs from "./components/EmailLogs";
import CampaignDetails from "./components/CampaignDetails";
import  CampaignForm from "./components/CampaignForm";

const EmailMarketing = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  // CAMPAIGNS STATE
  const [campaigns, setCampaigns] = useState([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [campaignsError, setCampaignsError] = useState("");
  const [campaignsRefresh, setCampaignsRefresh] = useState(0);

  // CREATE CAMPAIGN STATE
  const [campaignForm, setCampaignForm] = useState({
    subject: "",
    content: "",
  });

  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [createCampaignError, setCreateCampaignError] = useState("");
  const [createCampaignSuccess, setCreateCampaignSuccess] = useState("");

  const menuItems = [
    {
      id: "overview",
      label: "Overview",
      icon: <MdDashboard />,
    },
    {
      id: "campaigns",
      label: "Campaigns",
      icon: <MdEmail />,
    },
    {
      id: "subscribers",
      label: "Subscribers",
      icon: <MdPeople />,
    },
    {
      id: "logs",
      label: "Email Logs",
      icon: <MdOutlineMail />,
    },
  ];

  const activeTitle =
    activeTab === "create"
      ? "Create campaign"
      : menuItems.find((item) => item.id === activeTab)?.label;

  // -------------------------------------
  // FETCH CAMPAIGNS
  // -------------------------------------

  useEffect(() => {
    if (activeTab !== "campaigns" && activeTab !== "overview") return;

    let isMounted = true;

    const fetchCampaigns = async () => {
      try {
        setCampaignsLoading(true);
        setCampaignsError("");

        const data = await getEmailCampaigns();

        if (isMounted) {
          setCampaigns(
            Array.isArray(data)
              ? data
              : Array.isArray(data.results)
                ? data.results
                : []
          );
        }
      } catch (error) {
        console.error("Campaign loading error:", error);

        if (isMounted) {
          setCampaignsError(
            error.response?.data?.detail ||
            error.response?.data?.error ||
            "Unable to load campaigns."
          );
        }
      } finally {
        if (isMounted) {
          setCampaignsLoading(false);
        }
      }
    };

    fetchCampaigns();

    return () => {
      isMounted = false;
    };
  }, [activeTab, campaignsRefresh]);

  // -------------------------------------
  // CAMPAIGN DATE
  // -------------------------------------

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleDateString();
  };

  // -------------------------------------
  // HANDLE CAMPAIGN INPUT
  // -------------------------------------

  const handleCampaignInput = (e) => {
    const { name, value } = e.target;

    setCampaignForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // -------------------------------------
  // OPEN CREATE CAMPAIGN
  // -------------------------------------

  const openCreateCampaign = () => {
    setCreateCampaignError("");
    setCreateCampaignSuccess("");
    setActiveTab("create");
  };

  // -------------------------------------
  // CREATE CAMPAIGN
  // -------------------------------------

  const handleCreateCampaign = async (e) => {
    e.preventDefault();

    setCreateCampaignError("");
    setCreateCampaignSuccess("");

    if (
      !campaignForm.subject.trim() ||
      !campaignForm.content.trim()
    ) {
      setCreateCampaignError(
        "Please enter a subject and email content."
      );
      return;
    }

    try {
      setCreatingCampaign(true);

      await createEmailCampaign({
        subject: campaignForm.subject.trim(),
        content: campaignForm.content.trim(),
      });

      setCampaignForm({
        subject: "",
        content: "",
      });

      setCreateCampaignSuccess("Campaign saved successfully.");

      setCampaignsRefresh((prev) => prev + 1);
      setActiveTab("campaigns");

    } catch (error) {
      console.error("Create campaign error:", error);

      setCreateCampaignError(
        error.response?.data?.error ||
        error.response?.data?.detail ||
        "Unable to create campaign."
      );
    } finally {
      setCreatingCampaign(false);
    }
  };

  // -------------------------------------
  // RENDER
  // -------------------------------------

  return (
    <Wrapper>
      <Main>
        {/* PAGE HEADER */}

        <Topbar>
          <div>
            <Breadcrumb>
              Workspace / Email Marketing
            </Breadcrumb>

            <PageTitle>{activeTitle}</PageTitle>
          </div>

          <CreateButton onClick={openCreateCampaign}>
            <MdAdd />
            Create campaign
          </CreateButton>
        </Topbar>

        {/* NAVIGATION */}

        <MarketingNav>
          {menuItems.map((item) => (
            <NavItem
              key={item.id}
              $active={activeTab === item.id}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavItem>
          ))}
        </MarketingNav>

        {/* -------------------------------------
            OVERVIEW
        ------------------------------------- */}

        {activeTab === "overview" && (
          <Content>
            <Welcome>
              <div>
                <WelcomeLabel>
                  ENOUZA MARKETING
                </WelcomeLabel>

                <h2>Make every message count.</h2>

                <p>
                  Manage your subscribers, create campaigns and
                  communicate with your audience.
                </p>
              </div>

              <WelcomeIcon>
                <MdEmail />
              </WelcomeIcon>
            </Welcome>

            <MarketingOverview />

            {/* RECENT CAMPAIGNS */}

            <SectionCard>
              <SectionHeader>
                <CardTitle>Recent campaigns</CardTitle>

                <TextButton
                  onClick={() => setActiveTab("campaigns")}
                >
                  View all
                </TextButton>
              </SectionHeader>

              {campaignsLoading ? (
                <CampaignMessage>
                  Loading campaigns...
                </CampaignMessage>
              ) : campaignsError ? (
                <CampaignMessage>
                  {campaignsError}
                  <TextButton
                    onClick={() =>
                      setCampaignsRefresh((prev) => prev + 1)
                    }
                  >
                    Try again
                  </TextButton>
                </CampaignMessage>
              ) : campaigns.length > 0 ? (
                <RecentCampaigns>
                  {campaigns.slice(0, 4).map((campaign) => (
                    <RecentCampaign key={campaign.id}>
                      <div>
                        <strong>{campaign.subject}</strong>

                        <small>
                          {formatDate(campaign.created_at)}
                        </small>
                      </div>

                      <CampaignStatus
                        $status={campaign.status}
                      >
                        {campaign.status}
                      </CampaignStatus>
                    </RecentCampaign>
                  ))}
                </RecentCampaigns>
              ) : (
                <EmptyState>
                  <MdEmail />

                  <h3>No campaigns yet</h3>

                  <p>
                    Your campaigns will appear here.
                  </p>

                  <TextButton onClick={openCreateCampaign}>
                    Create your first campaign
                  </TextButton>
                </EmptyState>
              )}
            </SectionCard>
          </Content>
        )}

        {/* -------------------------------------
            CAMPAIGNS
        ------------------------------------- */}

        {activeTab === "campaigns" && (
  <CampaignList
    campaigns={campaigns}
    loading={campaignsLoading}
    error={campaignsError}
    onSelect={(campaign) => {
      setSelectedCampaignId(campaign.id);
      setActiveTab("details");
    }}
    onCreate={openCreateCampaign}
    onRefresh={() =>
      setCampaignsRefresh((prev) => prev + 1)
    }
  />
)}

{activeTab === "details" && selectedCampaignId && (
  <CampaignDetails
    campaignId={selectedCampaignId}
    onBack={() => setActiveTab("campaigns")}
    onEdit={() => setActiveTab("edit-campaign")}
    onSent={() => {
      setCampaignsRefresh((prev) => prev + 1);
    }}
  />
)}

{activeTab === "edit-campaign" && selectedCampaignId && (
  <CampaignForm
    campaignId={selectedCampaignId}
    onBack={() => setActiveTab("details")}
    onSaved={() => {
      setActiveTab("details");
      setCampaignsRefresh((prev) => prev + 1);
    }}
  />
)}

        {/* -------------------------------------
            SUBSCRIBERS
        ------------------------------------- */}

        {activeTab === "subscribers" && (
          <CampaignsContent>
            <SubscriberList />
          </CampaignsContent>
        )}

        {/* -------------------------------------
            EMAIL LOGS
        ------------------------------------- */}

        {activeTab === "logs" && (
          <CampaignsContent>
            <EmailLogs />
          </CampaignsContent>
        )}

        {/* -------------------------------------
            CREATE CAMPAIGN
        ------------------------------------- */}

        {activeTab === "create" && (
          <CreateCampaignContent>
            <CreateCampaignHeader>
              <div>
                <h2>Create a campaign</h2>

                <p>
                  Prepare a marketing email for your subscribers.
                </p>
              </div>
            </CreateCampaignHeader>

            <CreateCampaignCard>
              <form onSubmit={handleCreateCampaign}>
                <FormGroup>
                  <FormLabel htmlFor="campaign-subject">
                    Email subject
                  </FormLabel>

                  <FormInput
                    id="campaign-subject"
                    type="text"
                    name="subject"
                    placeholder="Enter your email subject"
                    value={campaignForm.subject}
                    onChange={handleCampaignInput}
                    maxLength={200}
                    required
                  />

                  <FormHint>
                    Write a clear subject that encourages subscribers
                    to open your email.
                  </FormHint>
                </FormGroup>

                <FormGroup>
                  <FormLabel htmlFor="campaign-content">
                    Email content
                  </FormLabel>

                  <FormTextarea
                    id="campaign-content"
                    name="content"
                    placeholder="Write your marketing email here..."
                    value={campaignForm.content}
                    onChange={handleCampaignInput}
                    rows={14}
                    required
                  />

                  <FormHint>
                    You can prepare and save your email content as a draft.
                  </FormHint>
                </FormGroup>

                {createCampaignError && (
                  <FormFeedback $success={false}>
                    {createCampaignError}
                  </FormFeedback>
                )}

                {createCampaignSuccess && (
                  <FormFeedback $success>
                    {createCampaignSuccess}
                  </FormFeedback>
                )}

                <FormActions>
                  <CancelButton
                    type="button"
                    onClick={() => setActiveTab("campaigns")}
                    disabled={creatingCampaign}
                  >
                    Cancel
                  </CancelButton>

                  <SaveCampaignButton
                    type="submit"
                    disabled={creatingCampaign}
                  >
                    {creatingCampaign ? (
                      "Saving..."
                    ) : (
                      <>
                        <MdAdd />
                        Save campaign
                      </>
                    )}
                  </SaveCampaignButton>
                </FormActions>
              </form>
            </CreateCampaignCard>
          </CreateCampaignContent>
        )}
      </Main>
    </Wrapper>
  );
};

export default EmailMarketing;

// =====================================
// GENERAL LAYOUT
// =====================================

const Wrapper = styled.div`
  min-height: 100vh;
  background: #f7f5f0;
  color: #1d1c1a;
  font-family: inherit;
`;

const Main = styled.main`
  width: 100%;
  min-width: 0;
`;

const Topbar = styled.header`
  min-height: 105px;
  padding: 25px 40px;
  background: #fff;
  border-bottom: 1px solid #eae7df;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;

  @media (max-width: 600px) {
    padding: 20px 15px;
    align-items: flex-start;
    flex-direction: column;
  }
`;

const Breadcrumb = styled.p`
  color: #99938a;
  font-size: 11px;
  margin: 0 0 8px;
`;

const PageTitle = styled.h1`
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 30px;
  font-weight: 500;
  margin: 0;
`;

const CreateButton = styled.button`
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 12px 17px;
  border: none;
  border-radius: 5px;
  background: #1d1c1a;
  color: white;
  font-size: 12px;
  cursor: pointer;
  transition: 0.2s;

  &:hover {
    background: #393630;
  }

  svg {
    font-size: 17px;
  }
`;

// =====================================
// NAVIGATION
// =====================================

const MarketingNav = styled.nav`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 15px 40px;
  background: #fff;
  border-bottom: 1px solid #eae7df;
  overflow-x: auto;

  @media (max-width: 600px) {
    padding: 12px 15px;
  }
`;

const NavItem = styled.button`
  display: flex;
  align-items: center;
  gap: 9px;
  white-space: nowrap;
  border: none;
  border-radius: 5px;
  padding: 11px 15px;
  background: ${({ $active }) =>
    $active ? "#1d1c1a" : "transparent"};
  color: ${({ $active }) =>
    $active ? "#fff" : "#625e57"};
  cursor: pointer;
  font-size: 12px;
  transition: 0.2s;

  &:hover {
    background: #393630;
    color: #fff;
  }

  svg {
    font-size: 17px;
    flex-shrink: 0;
  }
`;

// =====================================
// OVERVIEW
// =====================================

const Content = styled.div`
  padding: 35px 40px;

  @media (max-width: 600px) {
    padding: 20px 15px;
  }
`;

const Welcome = styled.div`
  background: #e4ded4;
  border-radius: 9px;
  padding: 35px 40px;
  margin-bottom: 25px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;

  h2 {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 34px;
    font-weight: 500;
    margin: 12px 0;
  }

  p {
    color: #625e57;
    font-size: 13px;
    line-height: 1.7;
    margin: 0;
    max-width: 500px;
  }

  @media (max-width: 600px) {
    padding: 25px 20px;

    h2 {
      font-size: 27px;
    }
  }
`;

const WelcomeLabel = styled.span`
  color: #8d7655;
  font-size: 10px;
  letter-spacing: 2px;
`;

const WelcomeIcon = styled.div`
  width: 70px;
  height: 70px;
  min-width: 70px;
  border: 1px solid #b39a76;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #8d7655;
  font-size: 30px;

  @media (max-width: 600px) {
    display: none;
  }
`;

const SectionCard = styled.div`
  margin-top: 25px;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 8px;
  padding: 25px;
`;

const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
`;

const CardTitle = styled.h3`
  font-size: 14px;
  font-weight: 600;
  margin: 0;
`;

const TextButton = styled.button`
  border: none;
  background: transparent;
  color: #8d7655;
  font-size: 12px;
  cursor: pointer;
  text-decoration: underline;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 35px 10px;

  svg {
    font-size: 35px;
    color: #b39a76;
  }

  h3 {
    font-size: 14px;
    margin: 15px 0 7px;
  }

  p {
    font-size: 12px;
    color: #99938a;
  }
`;

// =====================================
// RECENT CAMPAIGNS
// =====================================

const RecentCampaigns = styled.div`
  margin-top: 15px;
`;

const RecentCampaign = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid #eeeae3;

  &:last-child {
    border-bottom: none;
  }

  > div {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }

  strong {
    font-size: 12px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    font-size: 10px;
    color: #99938a;
  }
`;

const CampaignStatus = styled.span`
  width: fit-content;
  padding: 6px 10px;
  border-radius: 20px;
  font-size: 10px;
  text-transform: capitalize;
  white-space: nowrap;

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

const CampaignMessage = styled.div`
  padding: 25px 10px;
  text-align: center;
  color: #777169;
  font-size: 13px;

  button {
    display: block;
    margin: 12px auto 0;
  }
`;

// =====================================
// CAMPAIGNS / SUBSCRIBERS / LOGS
// =====================================

const CampaignsContent = styled.div`
  padding: 35px 40px;

  @media (max-width: 600px) {
    padding: 20px 15px;
  }
`;

// =====================================
// CREATE CAMPAIGN
// =====================================

const CreateCampaignContent = styled.div`
  padding: 35px 40px;

  @media (max-width: 600px) {
    padding: 20px 15px;
  }
`;

const CreateCampaignHeader = styled.div`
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
`;

const CreateCampaignCard = styled.div`
  max-width: 850px;
  padding: 30px;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 8px;

  @media (max-width: 600px) {
    padding: 20px 15px;
  }
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-bottom: 25px;
`;

const FormLabel = styled.label`
  color: #1d1c1a;
  font-size: 12px;
  font-weight: 600;
`;

const FormInput = styled.input`
  width: 100%;
  box-sizing: border-box;
  padding: 13px 14px;
  border: 1px solid #ded9d0;
  border-radius: 5px;
  outline: none;
  background: #fff;
  color: #1d1c1a;
  font-family: inherit;
  font-size: 13px;
  transition: border-color 0.2s;

  &:focus {
    border-color: #b39a76;
  }

  &::placeholder {
    color: #aaa49b;
  }
`;

const FormTextarea = styled.textarea`
  width: 100%;
  box-sizing: border-box;
  padding: 14px;
  border: 1px solid #ded9d0;
  border-radius: 5px;
  outline: none;
  background: #fff;
  color: #1d1c1a;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.7;
  resize: vertical;
  min-height: 220px;
  transition: border-color 0.2s;

  &:focus {
    border-color: #b39a76;
  }

  &::placeholder {
    color: #aaa49b;
  }
`;

const FormHint = styled.small`
  color: #99938a;
  font-size: 10px;
  line-height: 1.5;
`;

const FormFeedback = styled.div`
  padding: 13px 15px;
  margin-bottom: 20px;
  border-radius: 5px;
  font-size: 12px;

  background: ${({ $success }) =>
    $success ? "#eaf4ec" : "#fff5f5"};

  border: 1px solid ${({ $success }) =>
    $success ? "#cfe5d3" : "#e8caca"};

  color: ${({ $success }) =>
    $success ? "#347548" : "#a33a3a"};
`;

const FormActions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  padding-top: 20px;
  border-top: 1px solid #eeeae3;

  @media (max-width: 450px) {
    flex-direction: column-reverse;

    button {
      width: 100%;
      justify-content: center;
    }
  }
`;

const CancelButton = styled.button`
  padding: 12px 18px;
  border: 1px solid #ded9d0;
  border-radius: 5px;
  background: #fff;
  color: #625e57;
  font-size: 12px;
  cursor: pointer;

  &:hover {
    background: #f7f5f0;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SaveCampaignButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 19px;
  border: none;
  border-radius: 5px;
  background: #1d1c1a;
  color: #fff;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: #393630;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  svg {
    font-size: 17px;
  }
`;
