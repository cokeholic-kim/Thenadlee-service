import React from 'react';
import { Link } from 'react-router-dom';
import { findTravelMode } from '../route/travelModes';
import SpotThumbPlaceholder from '../community/SpotThumbPlaceholder';
import { startItineraryPath } from './articlePaths';

// 일정 카드 (매거진 글·테마 모음): 장소 미리보기 + "이 일정으로 시작하기"(지도에서 불러와 고쳐 쓰기). onStart: 누를 때 통계용
const ItineraryCard = ({ itinerary, note, onStart }) => (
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
                <Link className="article-itinerary__start" to={startItineraryPath(itinerary)} onClick={onStart}>이 일정으로 시작하기</Link>
                <Link to={`/itinerary/${itinerary.id}`}>일정 자세히 보기</Link>
            </div>
        </div>
    </aside>
);

export default ItineraryCard;
