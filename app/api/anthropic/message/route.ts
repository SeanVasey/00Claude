import { NextRequest, NextResponse } from "next/server";

// Only forward known-good model IDs upstream — never a caller-supplied string.
const DEFAULT_MODEL = "claude-opus-4-8";
const ALLOWED_MODELS = new Set([
  "claude-opus-4-8",
  "claude-sonnet-4-6",
  "claude-haiku-4-5",
]);

const MAX_PROMPT_CHARS = 8_000;

// Best-effort fixed-window rate limit. In-memory state is per serverless
// instance, so this is a cost guard, not a hard security boundary — pair it
// with platform-level protection (Vercel WAF / firewall rules) in production.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    // Prune expired buckets opportunistically to bound memory.
    if (rateBuckets.size > 1_000) {
      for (const [key, b] of rateBuckets) {
        if (now >= b.resetAt) rateBuckets.delete(key);
      }
    }
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX_REQUESTS;
}

const SYSTEM_PROMPTS: Record<string, string> = {
  agent:
    'You are an expert at creating AGENTS.md agent configuration documents for use with Claude Code and other AI coding assistants. Generate well-structured markdown documents with clear sections, practical examples, and production-ready content. Use ## and ### headers, code blocks with language tags, checklists where appropriate, and concise but thorough documentation.',
  skill:
    'You are an expert at creating SKILL.md skill documentation for use with Claude Code and other AI coding assistants. Generate well-structured markdown documents describing repeatable workflows, pipelines, or capabilities. Include clear steps, code examples, and quality checks.',
  template:
    'You are an expert at creating CLAUDE.md project configuration templates for use with Claude Code. Generate well-structured markdown documents with role definitions, principles, verification protocols, and required file specifications.',
  prompt:
    'You are an expert at creating structured prompts for use with AI coding assistants. Generate well-structured markdown documents with clear objectives, evaluation criteria, and example outputs.',
};

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY not configured" },
      { status: 503 }
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  try {
    const { prompt, docType, model } = await request.json();

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "prompt is required" },
        { status: 400 }
      );
    }

    if (prompt.length > MAX_PROMPT_CHARS) {
      return NextResponse.json(
        { error: `prompt exceeds ${MAX_PROMPT_CHARS} characters` },
        { status: 400 }
      );
    }

    const systemPrompt =
      SYSTEM_PROMPTS[docType] || SYSTEM_PROMPTS.agent;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: ALLOWED_MODELS.has(model) ? model : DEFAULT_MODEL,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      return NextResponse.json(
        { error: `Anthropic API error: ${res.status}`, details: errorText },
        { status: 502 }
      );
    }

    const data = await res.json();

    if (!Array.isArray(data.content) || data.content.length === 0) {
      return NextResponse.json(
        { error: "Unexpected API response format", details: JSON.stringify(data) },
        { status: 502 }
      );
    }

    const content = data.content
      .map((block: { type: string; text?: string }) =>
        block.type === "text" ? block.text : ""
      )
      .join("");

    if (!content) {
      return NextResponse.json(
        { error: "API returned empty content" },
        { status: 502 }
      );
    }

    return NextResponse.json({ content });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
