export const errorHandler = (error, _req, res, _next) => {
  console.error("Request failed:", error.message);
  return res.status(500).json({
    success: false,
    message: "An unexpected error occurred.",
  });
};
