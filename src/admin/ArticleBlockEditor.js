import React from 'react';
import ImageUploadField from './ImageUploadField';
import ItineraryPicker from './ItineraryPicker';
import { ARTICLE_LIMITS, BLOCK_TYPES, blockLabel, moveBlock, newBlock } from './articleBlocks';

const { textMax: TEXT_MAX, captionMax: CAPTION_MAX, maxBlocks: MAX_BLOCKS } = ARTICLE_LIMITS;

const PickedItinerary = ({ block, onChange }) => (
    <div className="admin-picker__picked">
        {block.itinerary
            ? <span><strong>{block.itinerary.title}</strong> <small>{block.itinerary.authorNickName} · {block.itinerary.dayCount}일 · {block.itinerary.spotCount}곳</small></span>
            : <span className="admin-badge is-muted">지금은 공개 일정이 아니라 글에서 빠져 보여요</span>}
        <button type="button" className="admin-button" onClick={() => onChange({ itineraryId: null, itinerary: null })}>다른 일정으로</button>
    </div>
);

const ItineraryFields = ({ block, cityName, onChange }) => (
    <>
        {block.itineraryId
            ? <PickedItinerary block={block} onChange={onChange} />
            : <ItineraryPicker cityName={cityName} onPick={(card) => onChange({ itineraryId: card.id, itinerary: card })} />}
        <input value={block.text} maxLength={CAPTION_MAX} placeholder="한 줄 소개 (예: 버스만 타고 도는 하루)" aria-label="일정 소개"
            onChange={(e) => onChange({ text: e.target.value })} />
    </>
);

const BlockFields = ({ block, cityName, onChange }) => {
    if (block.type === 'HEADING') {
        return <input value={block.text} maxLength={CAPTION_MAX} placeholder="소제목" aria-label="소제목" onChange={(e) => onChange({ text: e.target.value })} />;
    }
    if (block.type === 'TEXT') {
        return <textarea rows="6" value={block.text} maxLength={TEXT_MAX} placeholder="본문 (빈 줄로 문단을 나눠요)" aria-label="본문" onChange={(e) => onChange({ text: e.target.value })} />;
    }
    if (block.type === 'IMAGE') {
        return (
            <>
                <ImageUploadField id={`${block.key}-image`} label="사진" value={block.imageUrl} onChange={(url) => onChange({ imageUrl: url })} />
                <input value={block.text} maxLength={CAPTION_MAX} placeholder="사진 설명 (선택)" aria-label="사진 설명" onChange={(e) => onChange({ text: e.target.value })} />
            </>
        );
    }
    return <ItineraryFields block={block} cityName={cityName} onChange={onChange} />;
};

const BlockItem = ({ block, index, count, cityName, onChange, onMove, onRemove }) => (
    <li className={`admin-blocks__item is-${block.type.toLowerCase()}`}>
        <div className="admin-blocks__head">
            <strong>{index + 1}. {blockLabel(block.type)}</strong>
            <button type="button" className="admin-button" disabled={index === 0} onClick={() => onMove(-1)} aria-label="위로">↑</button>
            <button type="button" className="admin-button" disabled={index === count - 1} onClick={() => onMove(1)} aria-label="아래로">↓</button>
            <button type="button" className="admin-button is-danger" onClick={onRemove}>빼기</button>
        </div>
        <BlockFields block={block} cityName={cityName} onChange={onChange} />
    </li>
);

// 글 본문 블록 편집 (소제목·글·사진·일정 카드를 원하는 순서로). onChange 에는 (이전 블록 → 새 블록) 함수를 넘김
const ArticleBlockEditor = ({ blocks, cityName, onChange }) => {
    const update = (index, patch) => onChange((prev) => prev.map((block, i) => (i === index ? { ...block, ...patch } : block)));
    return (
        <div className="admin-blocks">
            <ol className="admin-blocks__list">
                {blocks.map((block, index) => (
                    <BlockItem key={block.key} block={block} index={index} count={blocks.length} cityName={cityName}
                        onChange={(patch) => update(index, patch)} onMove={(delta) => onChange((prev) => moveBlock(prev, index, delta))}
                        onRemove={() => onChange((prev) => prev.filter((_, i) => i !== index))} />
                ))}
            </ol>
            <div className="admin-blocks__add">
                <span>블록 추가</span>
                {BLOCK_TYPES.map((item) => (
                    <button key={item.type} type="button" className="admin-button" disabled={blocks.length >= MAX_BLOCKS}
                        onClick={() => onChange((prev) => [...prev, newBlock(item.type)])}>+ {item.label}</button>
                ))}
            </div>
        </div>
    );
};

export default ArticleBlockEditor;
