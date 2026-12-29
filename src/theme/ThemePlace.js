import React from 'react';
import { Link } from 'react-router-dom';
import { CITY_NAMES } from '../seo/pageMeta';
import { trackEvent } from '../analytics/analytics';
import SpotThumbPlaceholder from '../community/SpotThumbPlaceholder';
import ItineraryCard from '../article/ItineraryCard';
import { ARTICLES_PATH, articlePath } from '../article/articlePaths';
import { guidePath } from '../guide/guidePaths';
import { themeSpotPath } from '../itinerary/planLink';
import { findPlaceArticle, guideMonthOf, itineraryIdOf, pickSpots, toItineraryCard } from './themeContent';

// 누른 뒤 지도에서 일정을 시작한 횟수 (값은 여행지 이름과 방법만)
const trackStart = (city, method) => trackEvent('start_from_theme', { city, method });

const ThemeSpot = ({ spot, city }) => (
    <li className="theme-spot">
        <div className="theme-spot__thumb">
            {spot.imageUrl ? <img src={spot.imageUrl} alt={spot.spotName} loading="lazy" referrerPolicy="no-referrer" /> : <SpotThumbPlaceholder category={spot.category} />}
        </div>
        <div className="theme-spot__body">
            <h4>{spot.spotName}</h4>
            <p>{spot.description}</p>
            <Link to={themeSpotPath(city, spot.id)} aria-label={`${spot.spotName} 지도에 담기`} onClick={() => trackStart(city, 'spot')}>지도에 담기</Link>
        </div>
    </li>
);

const PlaceItineraries = ({ place, plans, itineraries }) => place.itineraries
    .map((item) => toItineraryCard(itineraries[itineraryIdOf(item, plans[place.city])], item.photoSpot)).filter(Boolean)
    .map((card) => <ItineraryCard key={card.id} itinerary={card} onStart={() => trackStart(place.city, 'itinerary')} />);

// 글이 목록에서 밀려났거나 숨겨졌으면 그 여행지 글 목록으로
const PlaceLinks = ({ place, theme, articles, today }) => {
    const label = CITY_NAMES[place.city] || place.city;
    const article = findPlaceArticle(place, articles);
    const month = guideMonthOf(theme, today);
    return (
        <p className="theme-place__links">
            {article ? <Link to={articlePath(article.id)}>📖 {article.title}</Link> : <Link to={`${ARTICLES_PATH}?city=${place.city}`}>📖 {label} 여행 이야기</Link>}
            <Link to={guidePath(place.city, month)}>🗓 {label} {month}월 날씨·축제</Link>
        </p>
    );
};

// 테마 안의 여행지 하나: 소개 → 장소 카드(지도에 담기) → 일정 카드(이 일정으로 시작하기) → 글·월별 가이드
const ThemePlace = ({ place, theme, data, today }) => {
    const spots = pickSpots(place.spots, data.spots[place.city]);
    return (
        <article className="theme-place">
            <h3><span>{CITY_NAMES[place.city] || place.city}</span> {place.headline}</h3>
            <p className="theme-place__text">{place.text}</p>
            {data.loading && <p className="theme-place__loading">장소를 불러오는 중…</p>}
            {spots.length > 0 && <ul className="theme-spots">{spots.map((spot) => <ThemeSpot key={spot.id} spot={spot} city={place.city} />)}</ul>}
            <PlaceItineraries place={place} plans={data.plans} itineraries={data.itineraries} />
            <PlaceLinks place={place} theme={theme} articles={data.articles} today={today} />
        </article>
    );
};

export default ThemePlace;
