import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateAiAssistantReply, recordAiFeedback } from "@/lib/ai-engine";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const chatSchema = z.object({
  message: z.string().min(1).max(1000),
  lang: z.enum(["en", "tr", "ru"]).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(2000),
      })
    )
    .max(10)
    .optional(),
});

const feedbackSchema = z.object({
  feedbackLogId: z.coerce.number().int().positive(),
  helpful: z.boolean(),
});

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/ai-assistant", req, async () => {
    const bounded = await readBoundedJsonBody(req, 16_384);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 30, inspectBodyText: bounded.rawText });
    if (guardErr) return guardErr;

    const fb = feedbackSchema.safeParse(bounded.data);
    if (fb.success) {
      const ok = recordAiFeedback(fb.data.feedbackLogId, fb.data.helpful);
      return NextResponse.json({ ok });
    }

    const parsed = chatSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
    }

    const result = await generateAiAssistantReply({
      message: parsed.data.message,
      uiLang: parsed.data.lang,
      history: parsed.data.history,
    });

    return NextResponse.json(result);
  });
}
