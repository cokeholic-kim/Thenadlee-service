import React from 'react';
import { Link } from 'react-router-dom';
import { trackEvent } from '../analytics/analytics';
import { findTravelMode } from '../route/travelModes';
import SpotThumbPlaceholder from '../community/SpotThumbPlaceholder';
import { startItineraryPath, toParagraphs } from './articlePaths';

// 글 속 일정 카드: 장소 미리보기 + "이 일정으로 시작하기"(지도에서 불러와 고쳐 쓰기)
const ItineraryCard = ({ itinerary, note }) => (
    <aside className="article-itinerary">
        <div className="article-itinerary__thumb">
            {itinerary.imageUrl ? <img src={itinerary.imageUrl} alt={`${itinerary.title} 대표 사진`} loading="lazy" referrerPolicy="no-referrer" /> : <SpotThumbPlaceholder />}
        </div>
        <div className="article-itinerary__body">
            <span className="article-itinerary__label">추천 일정</span>
            <strong>{itinerary.title}</strong>
            {note && <p className="article-itinerary__note">{note}</p>}
            <span className="article-itinerary__meta">
                {itinerary.dayCount}일 · {itinerary.spotCount}곳 · {findTravelMode(itinerary.travelMode)?.label || ''}
                {itinerary.authorNickName && ` · ${itinerary.authorNickName}님의 일정`}
                {itinerary.copyCount > 0 && ` · ${itinerary.copyCount}명이 가져감`}
            </span>
            {itinerary.spotNames?.length > 0 && <p className="article-itinerary__spots">{itinerary.spotNames.join(' → ')}{itinerary.spotCount > itinerary.spotNames.length && ' …'}</p>}
            <div className="article-itinerary__actions">
                <Link className="article-itinerary__start" to={startItineraryPath(itinerary)}
                    onClick={() => trackEvent('start_from_article', { city: itinerary.cityName, day_count: itinerary.dayCount })}>이 일정으로 시작하기</Link>
                <Link to={`/itinerary/${itinerary.id}`}>일정 자세히 보기</Link>
            </div>
        </div>
    </aside>
);

const Block = ({ block }) => {
    if (block.type === 'HEADING') return <h2>{block.text}</h2>;
    if (block.type === 'TEXT') return toParagraphs(block.text).map((paragraph) => <p key={paragraph}>{paragraph}</p>);
    if (block.type === 'IMAGE') {
        return (
            <figure className="article-page__figure">
                <img src={block.imageUrl} alt={block.text || ''} loading="lazy" />
                {block.text && <figcaption>{block.text}</figcaption>}
            </figure>
        );
    }
    return block.itinerary ? <ItineraryCard itinerary={block.itinerary} note={block.text} /> : null;
};

// 글 본문 블록 (서버가 순서대로 줌, 지금은 공개가 아닌 일정 카드는 서버가 빼고 줌)
// eslint-disable-next-line react/no-array-index-key
const ArticleBlocks = ({ blocks }) => blocks.map((block, index) => <Block key={index} block={block} />);

export default ArticleBlocks;
