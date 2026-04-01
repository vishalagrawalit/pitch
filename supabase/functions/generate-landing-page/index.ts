/// <reference path="../_shared/deno-types.d.ts" />

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { createOrContinueLandingGenerationJob, type ProcessRequest } from "../_shared/landing-generation.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await request.json()) as ProcessRequest;
    return await createOrContinueLandingGenerationJob(request, body);
  } catch (error) {
    return jsonResponse(
      {
        error: error instanceof Error ? error.message : "Unexpected landing page failure.",
      },
      { status: 500 },
    );
  }
});
