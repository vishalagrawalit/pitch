/// <reference path="../_shared/deno-types.d.ts" />

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  generateLandingPageFromBrief,
  type ProcessRequest,
} from "../_shared/process-content.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await request.json()) as ProcessRequest;
    const result = await generateLandingPageFromBrief(body);
    return jsonResponse(result);
  } catch (error) {
    return jsonResponse(
      {
        error: error instanceof Error ? error.message : "Unexpected landing page failure.",
      },
      { status: 500 },
    );
  }
});
