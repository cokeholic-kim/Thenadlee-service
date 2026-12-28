import React from 'react';
import { Link } from 'react-router-dom';
import { CITY_NAMES } from '../seo/pageMeta';
import { festivalPeriod } from './themeContent';

// 진행 중이거나 곧 열리는 축제 (끝난 축제는 저절로 빠지고, 하나도 없으면 칸 전체를 숨김)
const ThemeFestivals = ({ id, festivals, note }) => (festivals.length === 0 ? null : (
    <section id={id} className="theme-section">
        <h2>🎪 지금 갈 만한 축제</h2>
        <ul className="theme-festivals">{festivals.map((festival) => (
            <li key={festival.name}>
                <span className={`theme-festivals__status${festival.isOpen ? ' is-open' : ''}`}>{festival.isOpen ? '진행 중' : '예정'}</span>
                <div>
                    <strong>{festival.name}</strong>
                    <span>{festivalPeriod(festival)} · {CITY_NAMES[festival.city] || festival.city} {festival.place}</span>
                </div>
                <div className="theme-festivals__links">
                    {festival.url && <a href={festival.url} target="_blank" rel="noopener noreferrer">공식 안내</a>}
                    <Link to={`/map/${festival.city}`}>{CITY_NAMES[festival.city] || festival.city} 일정 만들기</Link>
                </div>
            </li>
        ))}</ul>
        <p className="theme-section__note">{note}</p>
    </section>
));

export default ThemeFestivals;
