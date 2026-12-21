import { BaseLlm, type BaseLlmConnection, type LlmRequest, type LlmResponse } from "@google/adk";

interface OpenRouterLlmConfig {
  apiKey?: string;
  model?: string;
  siteUrl?: string;
  appName?: string;
}

interface OpenRouterMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: {
      name: string;
      arguments: string;
    };
  }>;
  tool_call_id?: string;
}

interface OpenRouterToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

interface OpenRouterChoiceResponse {
  choices?: Array<{
    message?: {
      role?: string;
      content?: string | null;
      tool_calls?: Array<{
        id?: string;
        function?: {
          name?: string;
          arguments?: string;
        };
      }>;
    };
  }>;
}

const DEFAULT_OPENROUTER_MODEL =
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free";

function extractSystemInstructionText(instruction: unknown): string {
  if (!instruction) return "";
  if (typeof instruction === "string") return instruction;
  if (typeof instruction === "object") {
    const asObj = instruction as { parts?: Array<{ text?: string }> };
    if (Array.isArray(asObj.parts)) {
      return asObj.parts
        .map((p) => p.text ?? "")
        .filter(Boolean)
        .join("\n");
    }
    return JSON.stringify(instruction);
  }
  return String(instruction);
}

function normalizeSchema(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object") {
    return { type: "object", properties: {} };
  }
  const cloned = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;
  if (typeof cloned.type === "string") {
    cloned.type = cloned.type.toLowerCase();
  }
  if (cloned.properties && typeof cloned.properties === "object") {
    const props = cloned.properties as Record<string, unknown>;
    for (const key of Object.keys(props)) {
      props[key] = normalizeSchema(props[key]);
    }
  }
  if (cloned.items) {
    cloned.items = normalizeSchema(cloned.items);
  }
  return cloned;
}

function mapTools(llmRequest: LlmRequest): OpenRouterToolDefinition[] {
  const result: OpenRouterToolDefinition[] = [];
  const configTools = llmRequest.config?.tools;
  if (!Array.isArray(configTools)) return result;

  for (const tool of configTools) {
    if (
      tool &&
      typeof tool === "object" &&
      "functionDeclarations" in tool &&
      Array.isArray(tool.functionDeclarations)
    ) {
      for (const decl of tool.functionDeclarations) {
        if (!decl?.name) continue;
        result.push({
          type: "function",
          function: {
            name: decl.name,
            description: decl.description ?? "",
            parameters: normalizeSchema(decl.parametersJsonSchema ?? decl.parameters),
          },
        });
      }
    }
  }

  return result;
}

function mapContentsToMessages(llmRequest: LlmRequest): OpenRouterMessage[] {
  const messages: OpenRouterMessage[] = [];
  const systemText = extractSystemInstructionText(
    llmRequest.config?.systemInstruction,
  );
  if (systemText) {
    messages.push({ role: "system", content: systemText });
  }

  for (const content of llmRequest.contents ?? []) {
    const parts = content.parts ?? [];
    const textChunks: string[] = [];
    const toolCalls: NonNullable<OpenRouterMessage["tool_calls"]> = [];
    const toolResponses: Array<{ id: string; content: string }> = [];

    for (const part of parts) {
      if (part.text) {
        textChunks.push(part.text);
      }
      if (part.functionCall?.name) {
        toolCalls.push({
          id:
            part.functionCall.id ??
            `call_${Math.random().toString(36).slice(2, 10)}`,
          type: "function",
          function: {
            name: part.functionCall.name,
            arguments: JSON.stringify(part.functionCall.args ?? {}),
          },
        });
      }
      if (part.functionResponse) {
        toolResponses.push({
          id:
            part.functionResponse.id ??
            `call_${part.functionResponse.name ?? "tool"}`,
          content: JSON.stringify(part.functionResponse.response ?? {}),
        });
      }
    }

    if (toolResponses.length > 0) {
      for (const res of toolResponses) {
        messages.push({
          role: "tool",
          tool_call_id: res.id,
          content: res.content,
        });
      }
      continue;
    }

    if (content.role === "model") {
      messages.push({
        role: "assistant",
        content: textChunks.length > 0 ? textChunks.join("\n") : null,
        ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
      });
    } else if (textChunks.length > 0) {
      messages.push({
        role: "user",
        content: textChunks.join("\n"),
      });
    }
  }

  return messages;
}

/**
 * Custom Google ADK BaseLlm adapter targeting OpenRouter's OpenAI-compatible
 * chat completions API so ADK LlmAgent / SequentialAgent run on OpenRouter models.
 */
export class OpenRouterLlm extends BaseLlm {
  private readonly apiKey: string;
  private readonly siteUrl: string;
  private readonly appName: string;

  constructor(config: OpenRouterLlmConfig = {}) {
    const model =
      config.model?.trim() ||
      process.env.OPENROUTER_MODEL?.trim() ||
      DEFAULT_OPENROUTER_MODEL;
    super({ model });
    this.apiKey =
      config.apiKey?.trim() || process.env.OPENROUTER_API_KEY?.trim() || "";
    this.siteUrl =
      config.siteUrl?.trim() ||
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      "http://localhost:3000";
    this.appName = config.appName?.trim() || "JalaNusa Agent Orchestrator";
  }

  async *generateContentAsync(
    llmRequest: LlmRequest,
    _stream?: boolean,
    abortSignal?: AbortSignal,
  ): AsyncGenerator<LlmResponse, void> {
    if (!this.apiKey) {
      throw new Error("OPENROUTER_API_KEY belum dikonfigurasi di environment.");
    }

    const messages = mapContentsToMessages(llmRequest);
    const tools = mapTools(llmRequest);

    const payload: Record<string, unknown> = {
      model: this.model,
      messages,
      stream: false,
      temperature: 0.2,
    };
    if (tools.length > 0) {
      payload.tools = tools;
      payload.tool_choice = "auto";
    }

    const timeoutSignal = AbortSignal.timeout(60_000);
    const signal = abortSignal
      ? AbortSignal.any([abortSignal, timeoutSignal])
      : timeoutSignal;

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": this.siteUrl,
          "X-Title": this.appName,
        },
        body: JSON.stringify(payload),
        signal,
      },
    );

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(
        `OpenRouter API error (${response.status}): ${errBody.slice(0, 300)}`,
      );
    }

    const data = (await response.json()) as OpenRouterChoiceResponse;
    const message = data.choices?.[0]?.message;
    const parts: Array<Record<string, unknown>> = [];

    if (message?.content) {
      parts.push({ text: message.content });
    }

    if (Array.isArray(message?.tool_calls)) {
      for (const tc of message.tool_calls) {
        const name = tc.function?.name;
        if (!name) continue;
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(tc.function?.arguments || "{}") as Record<
            string,
            unknown
          >;
        } catch {
          args = {};
        }
        parts.push({
          functionCall: {
            id: tc.id ?? `call_${name}`,
            name,
            args,
          },
        });
      }
    }

    if (parts.length === 0) {
      parts.push({ text: "" });
    }

    yield {
      content: {
        role: "model",
        parts,
      },
      partial: false,
    } as LlmResponse;
  }

  async connect(_llmRequest: LlmRequest): Promise<BaseLlmConnection> {
    throw new Error("Live streaming connection belum didukung oleh OpenRouterLlm.");
  }
}
