import { emptyArticleForm, findBlockProblem, moveBlock, newBlock, parseItineraryId, toArticleForm, toArticlePayload } from './articleBlocks';

describe('articleBlocks', () => {
    test('블록 위아래 옮기기, 끝에서는 그대로', () => {
        const blocks = [newBlock('TEXT'), newBlock('IMAGE')];
        expect(moveBlock(blocks, 0, 1).map((b) => b.type)).toEqual(['IMAGE', 'TEXT']);
        expect(moveBlock(blocks, 0, -1)).toBe(blocks);
    });

    test('요청에는 종류에 맞는 값만', () => {
        const form = { ...emptyArticleForm('Jeju'), title: ' 제목 ', blocks: [
            { ...newBlock('TEXT'), text: '글', imageUrl: '/file/uploads/a.jpg', itineraryId: 3 },
            { ...newBlock('ITINERARY'), itineraryId: 7, imageUrl: 'x' },
        ] };
        const payload = toArticlePayload(form);
        expect(payload.title).toBe('제목');
        expect(payload.blocks).toEqual([
            { type: 'TEXT', text: '글', imageUrl: '', itineraryId: null },
            { type: 'ITINERARY', text: '', imageUrl: '', itineraryId: 7 },
        ]);
    });

    test('빈 블록 찾기', () => {
        expect(findBlockProblem([{ ...newBlock('TEXT'), text: '글' }, newBlock('IMAGE')])).toBe('2번째 사진 블록이 비어 있어요.');
        expect(findBlockProblem([{ ...newBlock('ITINERARY'), itineraryId: 1 }])).toBeNull();
    });

    test('일정 주소·번호 읽기', () => {
        expect(parseItineraryId('https://thenadlee.dothome.co.kr/itinerary/12')).toBe(12);
        expect(parseItineraryId('/map/Jeju?itinerary=34&group=1')).toBe(34);
        expect(parseItineraryId(' 56 ')).toBe(56);
        expect(parseItineraryId('제주')).toBeNull();
    });

    test('편집 응답을 폼으로', () => {
        const form = toArticleForm({ article: { cityName: 'Jeju', title: 't', summary: null, coverImageUrl: null },
            blocks: [{ type: 'ITINERARY', text: null, imageUrl: null, itineraryId: 5, itinerary: null }] });
        expect(form.summary).toBe('');
        expect(form.blocks[0]).toMatchObject({ type: 'ITINERARY', text: '', itineraryId: 5, itinerary: null });
    });
});
