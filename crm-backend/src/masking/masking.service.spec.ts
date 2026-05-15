import { Test, TestingModule } from '@nestjs/testing';
import { MaskingService } from './masking.service';

describe('MaskingService', () => {
    let service: MaskingService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [MaskingService],
        }).compile();

        service = module.get<MaskingService>(MaskingService);
    });

    it('should mask text and generate a token map', () => {
        const rawText = "Hi, Jonathan here. We pay Salesforce $50,000.";
        const result = service.maskText(rawText);

        expect(result.maskedText).not.toContain('Jonathan');
        expect(result.maskedText).not.toContain('Salesforce');
        expect(result.maskedText).not.toContain('$50,000');
        expect(Object.keys(result.tokenMap).length).toBeGreaterThan(0);
    });

    it('should generate unique tokens for identical values based on position', () => {
        const rawText = "Budget is $50,000 but competitor is $50,000.";
        const result = service.maskText(rawText);

        const tokens = Object.keys(result.tokenMap);
        expect(tokens.length).toBeGreaterThanOrEqual(2);
        expect(tokens[0]).not.toEqual(tokens[1]);
    });

    it('should unmask a nested JSON payload recursively', () => {
        const tokenMap = {
            '{{ORG_1}}': 'Acme Corp',
            '{{MONEY_1}}': '$30,000'
        };
        const payload = {
            account: '{{ORG_1}}',
            deals: [{ value: '{{MONEY_1}}' }]
        };

        const result: any = service.unmaskPayload(payload, tokenMap);

        expect(result.account).toEqual('Acme Corp');
        expect(result.deals[0].value).toEqual('$30,000');
    });
});