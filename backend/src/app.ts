import express from "express";

const app = express();

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

// Handle requests that don't match any registered route.
app.use((req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
      details: [],
    },
  });
});

export default app;
