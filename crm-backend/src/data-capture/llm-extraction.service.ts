import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';

export interface ParticipantExtraction {
  name: string | null;
  email: string | null;
  role: string | null;
}

export interface ScorecardEvaluation {
  topic: string;
  evaluation: string | number;
}

export interface InteractionDetailsExtraction {
  conversationType: 'Email' | 'Call' | 'Meeting' | null;
  sentiment: 'Positive' | 'Neutral' | 'Negative' | 'At-Risk' | null;
  summary: string | null;
  title?: string;
}

export interface CrmExtractionResult {
  crmContext: {
    accountName: string | null;
    dealName: string | null;
    dealValue: string | null;
    competitorName: string | null;
    industry?: string;
    closeDate?: string;
  };
  participants: ParticipantExtraction[];
  interactionDetails: InteractionDetailsExtraction;
  scorecardEvaluations: ScorecardEvaluation[];
}

const SYSTEM_PROMPT = `You are a CRM data extraction assistant. You will receive text that has been pre-processed with a PII masking system. All sensitive values have been replaced with typed tokens in the format {{TYPE_N}} where TYPE is one of: PERSON, ORG, MONEY, EMAIL, PHONE, and N is a sequential number (e.g. {{PERSON_1}}, {{ORG_2}}, {{MONEY_1}}).

Your task is to analyze the context surrounding these tokens and map them to the correct fields in the CRM schema below.

CRITICAL RULES:
- You MUST use the exact token strings (e.g. "{{PERSON_1}}") as the values for name, email, org, and monetary fields. Do NOT guess or invent real values.
- If a piece of information is not present in the text, you MUST return null for that field. Never hallucinate or infer missing data.
- The participants array must contain one entry per distinct person mentioned in the conversation.
- scorecardEvaluations must be an empty array [] if no explicit criteria, questions, or evaluation topics are discussed.

Return ONLY a valid JSON object with this exact structure and no additional text:
{
  "crmContext": {
    "accountName": "{{ORG_X}} token or null",
    "dealName": "string describing the deal or null",
    "dealValue": "{{MONEY_X}} token or null",
    "competitorName": "{{ORG_X}} token or null"
  },
  "participants": [
    {
      "name": "{{PERSON_X}} token",
      "email": "{{EMAIL_X}} token or null",
      "role": "string role extracted from context or null"
    }
  ],
  "interactionDetails": {
    "conversationType": "Email" | "Call" | "Meeting" | null,
    "sentiment": "Positive" | "Neutral" | "Negative" | "At-Risk" | null,
    "summary": "1-2 sentence overview or null"
  },
  "scorecardEvaluations": [
    { "topic": "string", "evaluation": "string or number" }
  ]
}`;

@Injectable()
export class LlmExtractionService {
  private groq: Groq;

  constructor(private readonly config: ConfigService) {
    this.groq = new Groq({ apiKey: this.config.get<string>('GROQ_API_KEY') });
  }

  async extractFromMaskedText(maskedText: string, skipDealExtraction: boolean = false): Promise<CrmExtractionResult> {
    const systemPrompt = skipDealExtraction
      ? SYSTEM_PROMPT.replace('"dealName": "string describing the deal or null",', '').replace('"dealValue": "{{MONEY_X}} token or null",', '')
      : SYSTEM_PROMPT;

    const response = await this.groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: maskedText },
      ],
    });

    const raw = response.choices[0].message.content ?? '{}';
    const parsed: CrmExtractionResult = JSON.parse(raw);

    return {
      crmContext: {
        accountName: parsed.crmContext?.accountName ?? null,
        dealName: parsed.crmContext?.dealName ?? null,
        dealValue: parsed.crmContext?.dealValue ?? null,
        competitorName: parsed.crmContext?.competitorName ?? null,
      },
      participants: Array.isArray(parsed.participants)
        ? parsed.participants.map((p) => ({
            name: p.name ?? null,
            email: p.email ?? null,
            role: p.role ?? null,
          }))
        : [],
      interactionDetails: {
        conversationType: parsed.interactionDetails?.conversationType ?? null,
        sentiment: parsed.interactionDetails?.sentiment ?? null,
        summary: parsed.interactionDetails?.summary ?? null,
      },
      scorecardEvaluations: Array.isArray(parsed.scorecardEvaluations)
        ? parsed.scorecardEvaluations
        : [],
    };
  }
}
