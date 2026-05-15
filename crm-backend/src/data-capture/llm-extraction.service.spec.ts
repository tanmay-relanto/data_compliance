import { Test, TestingModule } from '@nestjs/testing';
import { LlmExtractionService } from './llm-extraction.service';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';

jest.mock('groq-sdk', () => {
  return jest.fn().mockImplementation(() => {
    return {
      chat: {
        completions: {
          create: jest.fn(),
        },
      },
    };
  });
});

describe('LlmExtractionService', () => {
  let service: LlmExtractionService;
  let configService: ConfigService;
  let groqInstance: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LlmExtractionService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('fake-api-key'),
          },
        },
      ],
    }).compile();

    service = module.get<LlmExtractionService>(LlmExtractionService);
    configService = module.get<ConfigService>(ConfigService);
    groqInstance = (Groq as unknown as jest.Mock).mock.results[0].value;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('extractFromMaskedText', () => {
    it('should correctly parse a complete extraction', async () => {
      const mockResponse = {
        choices: [
          {
            message: {
              content: JSON.stringify({
                crmContext: {
                  accountName: '{{ORG_1}}',
                  dealName: 'Q3 Enterprise Expansion',
                  dealValue: '{{MONEY_1}}',
                  competitorName: '{{ORG_2}}',
                },
                participants: [
                  {
                    name: '{{PERSON_1}}',
                    email: '{{EMAIL_1}}',
                    role: 'CTO',
                  },
                ],
                interactionDetails: {
                  conversationType: 'Meeting',
                  sentiment: 'Positive',
                  summary: 'Great meeting with {{PERSON_1}}.',
                },
                scorecardEvaluations: [
                  { topic: 'Budget', evaluation: 'Approved' },
                ],
              }),
            },
          },
        ],
      };

      groqInstance.chat.completions.create.mockResolvedValue(mockResponse);

      const result = await service.extractFromMaskedText('some masked text');

      expect(groqInstance.chat.completions.create).toHaveBeenCalledWith({
        model: 'llama-3.3-70b-versatile',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: expect.any(String) },
          { role: 'user', content: 'some masked text' },
        ],
      });

      expect(result).toEqual({
        crmContext: {
          accountName: '{{ORG_1}}',
          dealName: 'Q3 Enterprise Expansion',
          dealValue: '{{MONEY_1}}',
          competitorName: '{{ORG_2}}',
        },
        participants: [
          {
            name: '{{PERSON_1}}',
            email: '{{EMAIL_1}}',
            role: 'CTO',
          },
        ],
        interactionDetails: {
          conversationType: 'Meeting',
          sentiment: 'Positive',
          summary: 'Great meeting with {{PERSON_1}}.',
        },
        scorecardEvaluations: [
          { topic: 'Budget', evaluation: 'Approved' },
        ],
      });
    });

    it('should correctly handle partial missing fields (nulls)', async () => {
      const mockResponse = {
        choices: [
          {
            message: {
              content: JSON.stringify({
                crmContext: {
                  accountName: null,
                  dealName: null,
                  dealValue: null,
                  competitorName: null,
                },
                participants: [
                  {
                    name: '{{PERSON_1}}',
                    email: null,
                    role: null,
                  },
                ],
                interactionDetails: {
                  conversationType: null,
                  sentiment: null,
                  summary: null,
                },
                scorecardEvaluations: [],
              }),
            },
          },
        ],
      };

      groqInstance.chat.completions.create.mockResolvedValue(mockResponse);

      const result = await service.extractFromMaskedText('some masked text');

      expect(result).toEqual({
        crmContext: {
          accountName: null,
          dealName: null,
          dealValue: null,
          competitorName: null,
        },
        participants: [
          {
            name: '{{PERSON_1}}',
            email: null,
            role: null,
          },
        ],
        interactionDetails: {
          conversationType: null,
          sentiment: null,
          summary: null,
        },
        scorecardEvaluations: [],
      });
    });

    it('should default to robust fallbacks if properties are completely missing from JSON', async () => {
      const mockResponse = {
        choices: [
          {
            message: {
              content: JSON.stringify({}),
            },
          },
        ],
      };

      groqInstance.chat.completions.create.mockResolvedValue(mockResponse);

      const result = await service.extractFromMaskedText('some masked text');

      expect(result).toEqual({
        crmContext: {
          accountName: null,
          dealName: null,
          dealValue: null,
          competitorName: null,
        },
        participants: [],
        interactionDetails: {
          conversationType: null,
          sentiment: null,
          summary: null,
        },
        scorecardEvaluations: [],
      });
    });
  });
});
