import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: {
    projectId:
      process.env.SANITY_STUDIO_PROJECT_ID ||
      process.env.VITE_SANITY_PROJECT_ID ||
      "52l97opy",
    dataset:
      process.env.SANITY_STUDIO_DATASET ||
      process.env.VITE_SANITY_DATASET ||
      "production",
  },
  deployment: {
    appId: "goyrpt100reoaovd68hhkxka",
  },
  studioHost: process.env.SANITY_STUDIO_HOST, // optional custom host
});

