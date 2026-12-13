
import ApiInstance from "../../../common/baseUrl"

// Get Email Marketing overview statistics
export const getEmailMarketingStats = async () => {
    const response = await ApiInstance.get(
        "/marketing/overview/stats/"
    );

    return response.data;
};

// Get all campaigns
export const getEmailCampaigns = async () => {
    const response = await ApiInstance.get(
        "/marketing/campaigns/"
    );

    return response.data;
};

// Create a campaign
export const createEmailCampaign = async (data) => {
    const response = await ApiInstance.post(
        "/marketing/campaigns/",
        data
    );

    return response.data;
};

// Get campaign details
export const getEmailCampaignDetails = async (id) => {
    const response = await ApiInstance.get(
        `/marketing/campaigns/${id}/`
    );

    return response.data;
};

// Update a campaign
export const updateEmailCampaign = async (id, data) => {
    const response = await ApiInstance.put(
        `/marketing/campaigns/${id}/`,
        data
    );

    return response.data;
};

// Send a campaign
export const sendEmailCampaign = async (id) => {
    const response = await ApiInstance.post(
        `/marketing/campaigns/${id}/send/`
    );

    return response.data;
};

// Get campaign statistics
export const getEmailCampaignStats = async (id) => {
    const response = await ApiInstance.get(
        `/marketing/campaigns/${id}/stats/`
    );

    return response.data;
};
