import ApiInstance from "../../common/baseUrl"

export const bulkCreateRatings = async (ratings) => {
  try {
    const response = await ApiInstance.post(
      "/ratings/bulk-create/",
      ratings
    );

    return response.data;
  } catch (error) {
    console.error(
      "Bulk ratings upload failed:",
      error.response?.data || error.message
    );

    throw error;
  }
};