
import React, { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import {
  MdPeople,
  MdSearch,
  MdRefresh,
  MdEmail,
  MdCheckCircle,
  MdCancel,
} from "react-icons/md";

import ApiInstance from "../../../../../common/baseUrl";

const SubscriberList = () => {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchSubscribers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await ApiInstance.get("/marketing/subscribers/");

      const data = response.data;
      setSubscribers(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to load subscribers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscribers();
  }, []);

  const filteredSubscribers = useMemo(() => {
    return subscribers.filter((subscriber) => {
      const email = subscriber.email || "";
      const matchesSearch = email
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        (filter === "active" && subscriber.is_active) ||
        (filter === "inactive" && !subscriber.is_active) ||
        (filter === "consented" && subscriber.marketing_consent);

      return matchesSearch && matchesFilter;
    });
  }, [subscribers, search, filter]);

  const activeCount = subscribers.filter(
    (subscriber) => subscriber.is_active
  ).length;

  const consentCount = subscribers.filter(
    (subscriber) => subscriber.marketing_consent
  ).length;

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString();
  };

  return (
    <Container>
      <Header>
        <div>
          <Title>Subscribers</Title>
          <Description>
            Manage your newsletter subscribers and their marketing preferences.
          </Description>
        </div>

        <RefreshButton onClick={fetchSubscribers} disabled={loading}>
          <MdRefresh />
          Refresh
        </RefreshButton>
      </Header>

      <StatsGrid>
        <StatCard>
          <StatIcon><MdPeople /></StatIcon>
          <div>
            <StatValue>{subscribers.length}</StatValue>
            <StatLabel>Total Subscribers</StatLabel>
          </div>
        </StatCard>

        <StatCard>
          <StatIcon><MdCheckCircle /></StatIcon>
          <div>
            <StatValue>{activeCount}</StatValue>
            <StatLabel>Active Subscribers</StatLabel>
          </div>
        </StatCard>

        <StatCard>
          <StatIcon><MdEmail /></StatIcon>
          <div>
            <StatValue>{consentCount}</StatValue>
            <StatLabel>Marketing Consent</StatLabel>
          </div>
        </StatCard>
      </StatsGrid>

      <Toolbar>
        <SearchBox>
          <MdSearch />
          <input
            type="text"
            placeholder="Search by email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </SearchBox>

        <FilterSelect
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Subscribers</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="consented">Marketing Consent</option>
        </FilterSelect>
      </Toolbar>

      <TableContainer>
        <Table>
          <thead>
            <tr>
              <th>Email Address</th>
              <th>Subscription Status</th>
              <th>Marketing Consent</th>
              <th>Date Joined</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="4" className="message">
                  Loading subscribers...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="4" className="message error">
                  {error}
                </td>
              </tr>
            ) : filteredSubscribers.length === 0 ? (
              <tr>
                <td colSpan="4" className="message">
                  No subscribers found.
                </td>
              </tr>
            ) : (
              filteredSubscribers.map((subscriber) => (
                <tr key={subscriber.id}>
                  <td className="email">
                    <MdEmail />
                    {subscriber.email}
                  </td>

                  <td>
                    <Status active={subscriber.is_active}>
                      {subscriber.is_active ? (
                        <MdCheckCircle />
                      ) : (
                        <MdCancel />
                      )}
                      {subscriber.is_active ? "Active" : "Inactive"}
                    </Status>
                  </td>

                  <td>
                    <Status active={subscriber.marketing_consent}>
                      {subscriber.marketing_consent
                        ? "Consented"
                        : "Not Consented"}
                    </Status>
                  </td>

                  <td>
                    {formatDate(
                      subscriber.created_at || subscriber.date_joined
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </TableContainer>

      <ResultsCount>
        Showing {filteredSubscribers.length} of {subscribers.length} subscribers
      </ResultsCount>
    </Container>
  );
};

export default SubscriberList;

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
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 22px;

  @media (max-width: 650px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 19px;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 9px;
`;

const StatIcon = styled.div`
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

const StatValue = styled.div`
  font-size: 23px;
  font-weight: 600;
`;

const StatLabel = styled.div`
  margin-top: 3px;
  color: #77736c;
  font-size: 12px;
`;

const Toolbar = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 15px;

  @media (max-width: 600px) {
    flex-direction: column;
  }
`;

const SearchBox = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 1;
  max-width: 400px;
  padding: 0 12px;
  border: 1px solid #ded4c4;
  border-radius: 7px;
  background: #fff;

  svg {
    color: #8a847a;
    font-size: 19px;
  }

  input {
    width: 100%;
    padding: 11px 0;
    border: none;
    outline: none;
    background: transparent;
    font-size: 13px;
  }
`;

const FilterSelect = styled.select`
  min-width: 170px;
  padding: 10px 12px;
  border: 1px solid #ded4c4;
  border-radius: 7px;
  background: #fff;
  color: #1d1c1a;
  outline: none;
  cursor: pointer;
`;

const TableContainer = styled.div`
  width: 100%;
  overflow-x: auto;
  border: 1px solid #eae7df;
  border-radius: 9px;
  background: #fff;
`;

const Table = styled.table`
  width: 100%;
  min-width: 700px;
  border-collapse: collapse;

  th {
    padding: 15px;
    background: #f7f5f0;
    color: #625e57;
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }

  td {
    padding: 15px;
    border-top: 1px solid #eae7df;
    font-size: 13px;
  }

  .email {
    display: flex;
    align-items: center;
    gap: 9px;
    font-weight: 500;

    svg {
      color: #b39a76;
      font-size: 18px;
    }
  }

  .message {
    padding: 35px;
    text-align: center;
    color: #77736c;
  }

  .error {
    color: #c0392b;
  }
`;

const Status = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: ${({ active }) => active ? "#23845b" : "#8a847a"};
  font-size: 12px;
  font-weight: 600;

  svg {
    font-size: 15px;
  }
`;

const ResultsCount = styled.p`
  margin-top: 13px;
  color: #77736c;
  font-size: 12px;
`;
