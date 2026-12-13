
import React, { useEffect, useState } from "react";
import styled from "styled-components";
import {
  MdRefresh,
  MdOutlineMail,
  MdCheckCircle,
  MdError,
  MdSchedule,
} from "react-icons/md";
import ApiInstance from "../../../../../common/baseUrl";

const EmailLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await ApiInstance.get("/marketing/logs/");

      setLogs(Array.isArray(response.data) ? response.data : response.data.results || []);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to load email logs."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case "sent":
      case "success":
        return <MdCheckCircle />;

      case "failed":
      case "error":
        return <MdError />;

      default:
        return <MdSchedule />;
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString();
  };

  return (
    <Container>
      <Header>
        <div>
          <Title>Email Logs</Title>
          <Description>
            Monitor your email delivery activity and failures.
          </Description>
        </div>

        <RefreshButton onClick={fetchLogs} disabled={loading}>
          <MdRefresh />
          Refresh
        </RefreshButton>
      </Header>

      <Stats>
        <StatCard>
          <MdOutlineMail />
          <div>
            <StatNumber>{logs.length}</StatNumber>
            <StatLabel>Total Emails</StatLabel>
          </div>
        </StatCard>

        <StatCard>
          <MdCheckCircle />
          <div>
            <StatNumber>
              {logs.filter((log) =>
                ["sent", "success"].includes(log.status?.toLowerCase())
              ).length}
            </StatNumber>
            <StatLabel>Successful</StatLabel>
          </div>
        </StatCard>

        <StatCard>
          <MdError />
          <div>
            <StatNumber>
              {logs.filter((log) =>
                ["failed", "error"].includes(log.status?.toLowerCase())
              ).length}
            </StatNumber>
            <StatLabel>Failed</StatLabel>
          </div>
        </StatCard>
      </Stats>

      <TableContainer>
        <Table>
          <thead>
            <tr>
              <th>Recipient</th>
              <th>Campaign</th>
              <th>Status</th>
              <th>Date</th>
              <th>Error</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="message">
                  Loading email logs...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="5" className="message error">
                  {error}
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan="5" className="message">
                  No email logs found.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.recipient || log.email || "—"}</td>
                  <td>{log.campaign_subject || log.subject || "—"}</td>
                  <td>
                    <Status status={log.status}>
                      {getStatusIcon(log.status)}
                      {log.status || "Unknown"}
                    </Status>
                  </td>
                  <td>{formatDate(log.created_at)}</td>
                  <td className="errorText">
                    {log.error_message || log.error || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </TableContainer>
    </Container>
  );
};

export default EmailLogs;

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
  font-size: 23px;
  margin: 0 0 7px;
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

const Stats = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 25px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled.div`
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 19px;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 9px;

  > svg {
    font-size: 25px;
    color: #b39a76;
  }
`;

const StatNumber = styled.div`
  font-size: 22px;
  font-weight: 600;
`;

const StatLabel = styled.div`
  font-size: 12px;
  color: #77736c;
  margin-top: 3px;
`;

const TableContainer = styled.div`
  width: 100%;
  overflow-x: auto;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 9px;
`;

const Table = styled.table`
  width: 100%;
  min-width: 850px;
  border-collapse: collapse;

  th {
    padding: 15px;
    text-align: left;
    background: #f7f5f0;
    color: #625e57;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }

  td {
    padding: 15px;
    border-top: 1px solid #eae7df;
    font-size: 13px;
    vertical-align: middle;
  }

  .message {
    text-align: center;
    padding: 35px;
    color: #77736c;
  }

  .error {
    color: #c0392b;
  }

  .errorText {
    color: #c0392b;
    max-width: 250px;
    overflow-wrap: anywhere;
  }
`;

const Status = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  text-transform: capitalize;
  font-size: 12px;
  font-weight: 600;
  color: ${({ status }) =>
    ["sent", "success"].includes(status?.toLowerCase())
      ? "#23845b"
      : ["failed", "error"].includes(status?.toLowerCase())
      ? "#c0392b"
      : "#a17c35"};
`;
