import React, { useEffect, useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import { useNewVersionOnMissing } from '../pwa/newVersionPage';
import usePageMeta from '../seo/usePageMeta';
import { PAGE_META, themePageMeta } from '../seo/pageMeta';
import { koreaDate } from '../marketing/promotionPeriod';
import ThemePlace from './ThemePlace';
import ThemeFestivals from './ThemeFestivals';
import useThemeData from './useThemeData';
import { findTheme, visibleFestivals } from './themeContent';
import '../article/Article.scss';
import './Theme.scss';

const FESTIVAL_ID = 'festival';

const ThemeHero = ({ theme, tabs }) => (
    <div className="theme-hero">
        <img src={theme.image} alt={theme.imageAlt} referrerPolicy="no-referrer" />
        <div className="theme-hero__text">
            <p className="theme-hero__eyebrow">{theme.eyebrow}</p>
            <h1>{theme.heading}</h1>
            <p>{theme.intro}</p>
            <nav aria-label="테마 바로가기">
                {tabs.map((tab) => <Link key={tab.id} to={`#${tab.id}`} replace>{tab.icon} {tab.name}</Link>)}
            </nav>
        </div>
        <small>사진 {theme.imageCredit}</small>
    </div>
);

const ThemeSection = ({ section, theme, data, today }) => (
    <section id={section.id} className="theme-section">
        <h2>{section.icon} {section.title}</h2>
        <p className="theme-section__intro">{section.intro}</p>
        {section.places.map((place) => <ThemePlace key={place.city} place={place} theme={theme} data={data} today={today} />)}
    </section>
);

// 바로가기(#onsen)를 누르거나 그 주소로 들어오면 그 칸으로 내려 줌
const useHashScroll = () => {
    const { hash, key } = useLocation();
    useEffect(() => {
        if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    }, [hash, key]);
};

const ThemeBody = ({ theme }) => {
    const data = useThemeData(theme);
    const today = koreaDate();
    const festivals = useMemo(() => visibleFestivals(theme.festivals, today), [theme, today]);
    const tabs = [...theme.sections, ...(festivals.length > 0 ? [{ id: FESTIVAL_ID, icon: '🎪', name: '축제' }] : [])];
    useHashScroll();
    return (
        <div className="theme-page">
            <ThemeHero theme={theme} tabs={tabs} />
            {theme.sections.map((section) => <ThemeSection key={section.id} section={section} theme={theme} data={data} today={today} />)}
            <ThemeFestivals id={FESTIVAL_ID} festivals={festivals} note={theme.festivalNote} />
            <nav className="theme-page__more" aria-label="더 둘러보기">
                <Link to="/explore">다른 여행자 일정 둘러보기</Link>
                <Link to="/articles">매거진 글 더 보기</Link>
            </nav>
        </div>
    );
};

// 테마 모음 (/themes/winter·japan): 여행지별로 흩어진 장소·공개 일정·글을 테마로 묶어 지도에서 바로 일정을 시작하게 함
const ThemePage = () => {
    const { theme: key } = useParams();
    const theme = useMemo(() => findTheme(key), [key]);
    usePageMeta(theme ? themePageMeta(theme) : PAGE_META.notFound);
    useNewVersionOnMissing(!theme);
    return (
        <PageLayout>
            {theme ? <ThemeBody theme={theme} /> : <div className="theme-page theme-page__missing"><p>찾을 수 없는 페이지예요.</p><Link to="/">여행지 고르러 가기</Link></div>}
        </PageLayout>
    );
};

export default ThemePage;
