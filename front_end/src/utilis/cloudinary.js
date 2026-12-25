
const isCloudinaryUrl = (url) => {
  return (
    typeof url === "string" &&
    url.includes("res.cloudinary.com") &&
    url.includes("/upload/")
  );
};

/**
 * Optimize Cloudinary image delivery.
 * Original uploaded images are never modified.
 */
export const optimizeCloudinaryImage = (
  url,
  {
    width,
    height,
    quality = "auto:good",
    format = "auto",
    dpr = "auto",
  } = {}
) => {
  if (!isCloudinaryUrl(url)) {
    return url;
  }

  const transformations = [
    `f_${format}`,
    `q_${quality}`,
  ];

  if (width) {
    transformations.push(`w_${width}`);
  }

  if (height) {
    transformations.push(`h_${height}`);
  }

  if (width || height) {
    transformations.push("c_limit");
  }

  if (dpr) {
    transformations.push(`dpr_${dpr}`);
  }

  return url.replace(
    "/upload/",
    `/upload/${transformations.join(",")}/`
  );
};

/**
 * Optimize Cloudinary video delivery.
 */
export const optimizeCloudinaryVideo = (
  url,
  {
    width,
    quality = "auto",
    format = "auto",
  } = {}
) => {
  if (!isCloudinaryUrl(url)) {
    return url;
  }

  const transformations = [
    `f_${format}`,
    `q_${quality}`,
  ];

  if (width) {
    transformations.push(`w_${width}`);
  }

  return url.replace(
    "/upload/",
    `/upload/${transformations.join(",")}/`
  );
};
