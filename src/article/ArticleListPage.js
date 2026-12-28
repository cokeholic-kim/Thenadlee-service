import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import { fetchArticles } from '../api/articleApi';
import { fetchCities } from '../api/cityApi';
import { getApiErrorMessage } from '../util/apiError';
import { toastError } from '../ui/feedback';
import usePageMeta from '../seo/usePageMeta';
import { PAGE_META } from '../seo/pageMeta';
import ArticleCard from './ArticleCard';
import SeasonThemeLinks from '../theme/SeasonThemeLinks';
import { koreaDate } from '../marketing/promotionPeriod';
import './Article.scss';

const useArticleList = (city) => {
    const [state, setState] = useState({ items: null, page: 1, hasMore: false, loading: false });
    const load = useCallback(async (page) => {
        setState((current) => ({ ...current, loading: true }));
        try {
            const result = await fetchArticles({ city: city || undefined, page });
            setState((current) => ({ items: page === 1 ? result.items : [...(current.items || []), ...result.items], page, hasMore: result.hasMore, loading: false }));
        } catch (error) {
            toastError(getApiErrorMessage(error));
            setState((current) => ({ ...current, items: current.items || [], loading: false }));
        }
    }, [city]);
    useEffect(() => { load(1); }, [load]);
    return { ...state, more: () => load(state.page + 1) };
};

const CityFilter = ({ cities, value, onChange }) => (
    <select className="article-list__filter" value={value} onChange={(e) => onChange(e.target.value)} aria-label="여행지">
        <option value="">모든 여행지</option>
        {cities.map((city) => <option key={city.name} value={city.name}>{city.displayName}</option>)}
    </select>
);

// 나들이 매거진 (/articles?city=): 에디터가 쓴 여행 이야기 + 바로 가져갈 수 있는 일정
const ArticleListPage = () => {
    usePageMeta(PAGE_META.articles);
    const [params, setParams] = useSearchParams();
    const city = params.get('city') || '';
    const [cities, setCities] = useState([]);
    const list = useArticleList(city);
    useEffect(() => { fetchCities().then(setCities).catch(() => setCities([])); }, []);
    return (
        <PageLayout>
            <div className="article-list">
                <h1>나들이 매거진</h1>
                <p className="article-list__intro">여행지를 잘 아는 에디터가 쓴 여행 이야기예요. 글 속 일정은 "이 일정으로 시작하기"로 바로 내 일정이 돼요.</p>
                <SeasonThemeLinks month={Number(koreaDate().slice(5, 7))} />
                <CityFilter cities={cities} value={city} onChange={(next) => setParams(next ? { city: next } : {}, { replace: true })} />
                {list.items === null && <p className="article-list__message">불러오는 중…</p>}
                {list.items?.length === 0 && <p className="article-list__message">아직 올라온 글이 없어요. 곧 에디터 글로 채워질 예정이에요.</p>}
                {list.items?.length > 0 && <ul className="article-grid">{list.items.map((item) => <ArticleCard key={item.id} article={item} />)}</ul>}
                {list.hasMore && <button type="button" className="article-list__more" disabled={list.loading} onClick={list.more}>{list.loading ? '불러오는 중…' : '더 보기'}</button>}
            </div>
        </PageLayout>
    );
};

export default ArticleListPage;
