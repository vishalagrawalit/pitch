/// <reference path="../_shared/deno-types.d.ts" />

import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  PROCESS_STREAM_HEADERS,
  generateCreativeBrief,
  generateLandingPageFromBrief,
  type ProcessRequest,
  type StreamEvent,
} from "../_shared/process-content.ts";

function createStreamResponse(body: ProcessRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      try {
        const briefResult = await generateCreativeBrief(body);
        send({
          type: "status",
          stage: "brief_request",
          message: "building the detailed request we send to openai",
        });
        send({ type: "creativeBriefRequest", value: briefResult.creativeBriefRequest });
        send({
          type: "status",
          stage: "creative_brief",
          message: "openai is writing the long-form landing page brief",
        });
        send({ type: "creativeBrief", value: briefResult.creativeBrief });
        send({
          type: "status",
          stage: "code_preview",
          message: "openai is writing the landing page code",
        });

        send({
          type: "status",
          stage: "structured_schema",
          message: "preparing the generated landing page for preview",
        });

        const landingPageResult = await generateLandingPageFromBrief({
          ...body,
          creativeBrief: briefResult.creativeBrief,
        });

        const generatedCode = landingPageResult.code ?? "";
        for (let index = 0; index < generatedCode.length; index += 180) {
          send({
            type: "previewCodeChunk",
            value: generatedCode.slice(index, index + 180),
          });
          await new Promise((resolve) => setTimeout(resolve, 20));
        }

        send({
          type: "status",
          stage: "complete",
          message: "landing page direction is ready",
        });
        send({ type: "result", payload: landingPageResult });
      } catch (error) {
        send({
          type: "error",
          message: error instanceof Error ? error.message : "Unexpected AI processing failure.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      ...corsHeaders,
      ...PROCESS_STREAM_HEADERS,
    },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = (await request.json()) as ProcessRequest;
    if (body.stream) {
      return createStreamResponse(body);
    }

    const briefResult = await generateCreativeBrief(body);
    const landingPageResult = await generateLandingPageFromBrief({
      ...body,
      creativeBrief: briefResult.creativeBrief,
    });

    return jsonResponse(landingPageResult);
  } catch (error) {
    return jsonResponse(
      {
        error: error instanceof Error ? error.message : "Unexpected AI processing failure.",
      },
      { status: 500 },
    );
  }
});
