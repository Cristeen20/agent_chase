import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const speedTest = tool(
  async () => {
    return JSON.stringify({ downloadMbps: 12, uploadMbps: 3, pingMs: 85 });
  },
  {
    name: "speed_test",
    description: "Runs an internet speed test on the user's connection.",
    schema: z.object({}),
  }
);

export const websiteLoadTest = tool(
  async ({ url }) => {
    return JSON.stringify({ url, loadTimeMs: 4200, status: 200 });
  },
  {
    name: "website_load_test",
    description: "Checks how long a website takes to load from the user's connection.",
    schema: z.object({
      url: z.string().describe("The website URL to test"),
    }),
  }
);
