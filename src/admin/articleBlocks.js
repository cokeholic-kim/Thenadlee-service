// 매거진 글 블록 편집 도우미 (서버 ArticleBlockType 과 같은 값)
export const BLOCK_TYPES = [
    { type: 'HEADING', label: '소제목' },
    { type: 'TEXT', label: '글' },
    { type: 'IMAGE', label: '사진' },
    { type: 'ITINERARY', label: '일정 카드' },
];

// 글 제한값 (서버 config.php 의 article 과 같은 값, 서버가 다시 확인함)
export const ARTICLE_LIMITS = { titleMax: 60, summaryMax: 160, maxBlocks: 60, textMax: 2000, captionMax: 200 };

export const STATUS_LABELS = { DRAFT: '임시 저장', PUBLISHED: '공개 중', HIDDEN: '관리자가 숨김' };

let keySeed = 0;
const nextKey = () => { keySeed += 1; return `block-${keySeed}`; };

export const blockLabel = (type) => BLOCK_TYPES.find((item) => item.type === type)?.label || type;

export const newBlock = (type) => ({ key: nextKey(), type, text: '', imageUrl: '', itineraryId: null, itinerary: null });

export const emptyArticleForm = (cityName = '') => ({ cityName, title: '', summary: '', coverImageUrl: '', blocks: [newBlock('TEXT')] });

// 서버 편집 응답 → 화면 폼
export const toArticleForm = (data) => ({
    cityName: data.article.cityName,
    title: data.article.title,
    summary: data.article.summary || '',
    coverImageUrl: data.article.coverImageUrl || '',
    blocks: (data.blocks || []).map((block) => ({
        ...newBlock(block.type), text: block.text || '', imageUrl: block.imageUrl || '', itineraryId: block.itineraryId, itinerary: block.itinerary,
    })),
});

export const moveBlock = (blocks, index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return blocks;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
};

// 화면 폼 → 서버 요청 (종류에 맞지 않는 값은 보내지 않음)
export const toArticlePayload = (form) => ({
    cityName: form.cityName,
    title: form.title.trim(),
    summary: form.summary.trim(),
    coverImageUrl: form.coverImageUrl.trim(),
    blocks: form.blocks.map((block) => ({
        type: block.type,
        text: block.text.trim(),
        imageUrl: block.type === 'IMAGE' ? block.imageUrl.trim() : '',
        itineraryId: block.type === 'ITINERARY' ? block.itineraryId : null,
    })),
});

// 저장 전에 빈 블록 알려 주기 (몇 번째 블록이 무엇이 비었는지)
export const findBlockProblem = (blocks) => {
    const index = blocks.findIndex((block) => (
        ((block.type === 'TEXT' || block.type === 'HEADING') && block.text.trim() === '')
        || (block.type === 'IMAGE' && block.imageUrl.trim() === '')
        || (block.type === 'ITINERARY' && !block.itineraryId)
    ));
    return index < 0 ? null : `${index + 1}번째 ${blockLabel(blocks[index].type)} 블록이 비어 있어요.`;
};

// "https://…/itinerary/12", "/map/Jeju?itinerary=12", "12" → 12 (못 읽으면 null)
export const parseItineraryId = (value) => {
    const text = String(value || '').trim();
    const match = text.match(/(?:itinerary[=/])(\d+)/) || text.match(/^(\d+)$/);
    return match ? Number(match[1]) : null;
};
