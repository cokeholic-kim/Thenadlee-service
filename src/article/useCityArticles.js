import { useEffect, useState } from 'react';
import { fetchArticles } from '../api/articleApi';

// 그 여행지의 최신 매거진 글 (지도 "여행 tip"·월별 가이드용, 못 불러오면 빈 목록)
const useCityArticles = (cityName) => {
    const [articles, setArticles] = useState([]);
    useEffect(() => {
        let alive = true;
        setArticles([]);
        if (cityName) fetchArticles({ city: cityName }).then((data) => alive && setArticles(data.items)).catch(() => {});
        return () => { alive = false; };
    }, [cityName]);
    return articles;
};

export default useCityArticles;
