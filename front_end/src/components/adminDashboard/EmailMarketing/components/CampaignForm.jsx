
import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { MdAdd, MdSave, MdArrowBack } from "react-icons/md";

import {
  createEmailCampaign,
  getEmailCampaignDetails,
  updateEmailCampaign,
} from "../../../Services/emailMarketingService";

const CampaignForm = ({ campaignId, onBack, onSaved }) => {
  const isEditing = Boolean(campaignId);

  const [formData, setFormData] = useState({
    subject: "",
    content: "",
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEditing) return;

    let mounted = true;

    const fetchCampaign = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getEmailCampaignDetails(campaignId);

        if (!mounted) return;

        if (data.status !== "draft") {
          setError("Only draft campaigns can be edited.");
          return;
        }

        setFormData({
          subject: data.subject || "",
          content: data.content || "",
        });
      } catch (err) {
        console.error("Campaign details error:", err);

        if (mounted) {
          setError(
            err.response?.data?.error ||
            err.response?.data?.detail ||
            "Unable to load campaign details."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchCampaign();

    return () => {
      mounted = false;
    };
  }, [campaignId, isEditing]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.subject.trim() || !formData.content.trim()) {
      setError("Please enter a subject and email content.");
      return;
    }

    try {
      setSaving(true);

      let response;

      const payload = {
        subject: formData.subject.trim(),
        content: formData.content.trim(),
      };

      if (isEditing) {
        response = await updateEmailCampaign(campaignId, payload);
      } else {
        response = await createEmailCampaign(payload);
      }

      if (onSaved) {
        onSaved(response);
      }
    } catch (err) {
      console.error("Save campaign error:", err);

      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to save campaign."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <CreateCampaignContent>
      <CreateCampaignHeader>
        <div>
          <h2>{isEditing ? "Edit campaign" : "Create a campaign"}</h2>
          <p>
            {isEditing
              ? "Update your marketing email draft."
              : "Prepare a marketing email for your subscribers."}
          </p>
        </div>
      </CreateCampaignHeader>

      <CreateCampaignCard>
        {loading ? (
          <CampaignMessage>Loading campaign...</CampaignMessage>
        ) : (
          <form onSubmit={handleSubmit}>
            <FormGroup>
              <FormLabel htmlFor="campaign-subject">
                Email subject
              </FormLabel>

              <FormInput
                id="campaign-subject"
                type="text"
                name="subject"
                placeholder="Enter your email subject"
                value={formData.subject}
                onChange={handleChange}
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
                value={formData.content}
                onChange={handleChange}
                rows={14}
                required
              />

              <FormHint>
                Your email content will be sent to active subscribers
                who have given marketing consent.
              </FormHint>
            </FormGroup>

            {error && <FormFeedback>{error}</FormFeedback>}

            <FormActions>
              <CancelButton
                type="button"
                onClick={onBack}
                disabled={saving}
              >
                <MdArrowBack />
                Cancel
              </CancelButton>

              <SaveCampaignButton
                type="submit"
                disabled={saving}
              >
                {saving ? (
                  "Saving..."
                ) : (
                  <>
                    {isEditing ? <MdSave /> : <MdAdd />}
                    {isEditing ? "Update campaign" : "Save campaign"}
                  </>
                )}
              </SaveCampaignButton>
            </FormActions>
          </form>
        )}
      </CreateCampaignCard>
    </CreateCampaignContent>
  );
};

export default CampaignForm;

// =====================================
// STYLES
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
  background: #fff5f5;
  border: 1px solid #e8caca;
  color: #a33a3a;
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
  display: flex;
  align-items: center;
  gap: 7px;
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

const CampaignMessage = styled.div`
  padding: 35px;
  text-align: center;
  color: #777169;
  font-size: 13px;
`;
