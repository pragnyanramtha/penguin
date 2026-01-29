import { describe, it, expect, vi } from 'vitest';
import { loadData } from '../src/js/dataLoader.js';

describe('dataLoader', () => {
    it('should parse CSV correctly', async () => {
        const mockCsv = `BirdId,Sex,Age,Breed Stage,DateGMT,TimeGMT,Latitude,Longitude,ArgosQuality
ADPE1,M,A,B,01/01/2000,12:00:00,-65.0,50.0,3`;

        global.fetch = vi.fn().mockResolvedValue({
            text: () => Promise.resolve(mockCsv)
        });

        const { penguinData, allTimestamps } = await loadData('/mock-path.csv');

        expect(penguinData).toHaveProperty('ADPE1');
        expect(penguinData.ADPE1.positions).toHaveLength(1);
        expect(penguinData.ADPE1.positions[0].lat).toBe(-65.0);
        expect(allTimestamps).toHaveLength(1);
    });
});
