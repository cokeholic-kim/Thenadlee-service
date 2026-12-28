import React from 'react';
import { trackEvent } from '../analytics/analytics';
import ItineraryCard from './ItineraryCard';
import { toParagraphs } from './articlePaths';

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
    const { itinerary } = block;
    return itinerary ? <ItineraryCard itinerary={itinerary} note={block.text}
        onStart={() => trackEvent('start_from_article', { city: itinerary.cityName, day_count: itinerary.dayCount })} /> : null;
};

// 글 본문 블록 (서버가 순서대로 줌, 지금은 공개가 아닌 일정 카드는 서버가 빼고 줌)
// eslint-disable-next-line react/no-array-index-key
const ArticleBlocks = ({ blocks }) => blocks.map((block, index) => <Block key={index} block={block} />);

export default ArticleBlocks;
