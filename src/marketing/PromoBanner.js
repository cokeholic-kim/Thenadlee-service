import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PROMOTIONS } from './mainContent';
import useBannerSlides from './useBannerSlides';
import useFeaturedArticles from './useFeaturedArticles';
import { activePromotions } from './promotionPeriod';
import { trackEvent } from '../analytics/analytics';
import './PromoBanner.scss';

// 사이트 안 주소는 Link, #places 는 여행지 목록으로 스크롤, 외부(제휴) 주소는 새 창 + 광고 링크 표시
const PromoLink = ({ promotion, active, onScroll }) => {
    const track = () => trackEvent('banner_click', { banner: promotion.id });
    const tabIndex = active ? undefined : -1;
    if (promotion.url) {
        return <a className='promoBanner__link' href={promotion.url} target='_blank' tabIndex={tabIndex} onClick={track}
            rel={promotion.sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}>{promotion.linkLabel}</a>;
    }
    if (promotion.path?.startsWith('#')) {
        return <a className='promoBanner__link' href={promotion.path} tabIndex={tabIndex} onClick={(e) => { track(); onScroll(e); }}>{promotion.linkLabel}</a>;
    }
    return <Link className='promoBanner__link' to={promotion.path} tabIndex={tabIndex} onClick={track}>{promotion.linkLabel}</Link>;
};

// 매거진 글 배너는 표지(없으면 글 속) 사진을 배경으로 (글씨가 보이게 어둡게 덮음)
const slideStyle = (promotion) => (promotion.image ? { backgroundImage: `linear-gradient(90deg, rgb(0 0 0 / 70%), rgb(0 0 0 / 25%)), url("${promotion.image}")` } : undefined);

// 버튼은 가려진 배너에도 그려 둠 (보이는 배너에만 그리면 넘길 때마다 배너 높이가 달라짐)
const Slide = ({ promotion, active, onScroll }) => (
    <li className={`promoBanner__slide is-${promotion.theme}`} style={slideStyle(promotion)} aria-hidden={!active}>
        <span className='promoBanner__label'>{promotion.sponsored ? '광고' : promotion.label}</span>
        <h2>{promotion.title}</h2>
        <p>{promotion.description}</p>
        <PromoLink promotion={promotion} active={active} onScroll={onScroll} />
        {promotion.image && promotion.imageCredit && <small className='promoBanner__credit'>사진 {promotion.imageCredit}</small>}
    </li>
);

const Dots = ({ count, index, onSelect }) => (
    <div className='promoBanner__dots'>
        {Array.from({ length: count }, (_, i) => (
            <button key={i} type='button' className={i === index ? 'active' : ''} aria-label={`${i + 1}번째 배너 보기`}
                aria-current={i === index} onClick={() => onSelect(i)} />
        ))}
    </div>
);

// 보는 동안에는 넘기지 않음: 마우스를 올렸을 때, 손가락을 대고 있을 때, 키보드로 버튼에 왔을 때
const pauseEvents = (setPaused) => {
    const onMouse = (paused) => (e) => e.pointerType === 'mouse' && setPaused(paused);
    return {
        onPointerEnter: onMouse(true), onPointerLeave: onMouse(false),
        onTouchStart: () => setPaused(true), onTouchEnd: () => setPaused(false), onTouchCancel: () => setPaused(false),
        onFocus: (e) => e.target.matches(':focus-visible') && setPaused(true), onBlur: () => setPaused(false),
    };
};

// 메인 배너: 관리자가 고른 매거진 글(먼저) + 계절 기획전·서비스 소개·제휴(항공권·관광 홍보) 배너를 돌아가며 보여 줌
const PromoBanner = ({ onScroll }) => {
    const articles = useFeaturedArticles();
    const promotions = useMemo(() => [...articles, ...activePromotions(PROMOTIONS)], [articles]);
    const [paused, setPaused] = useState(false);
    const { trackRef, index, goTo, onScroll: onSlide } = useBannerSlides(promotions.length, paused);
    if (promotions.length === 0) return null;
    return (
        <section className='promoBanner' aria-roledescription='carousel' aria-label='추천 배너' {...pauseEvents(setPaused)}>
            <ul className='promoBanner__track' ref={trackRef} onScroll={onSlide}>
                {promotions.map((item, i) => <Slide key={item.id} promotion={item} active={i === index} onScroll={onScroll} />)}
            </ul>
            {promotions.length > 1 && <Dots count={promotions.length} index={index} onSelect={goTo} />}
        </section>
    );
};

export default PromoBanner;
