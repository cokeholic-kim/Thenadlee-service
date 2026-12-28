import { useEffect, useState } from 'react';
import { fetchFeaturedArticles } from '../api/articleApi';
import { articlePath } from '../article/articlePaths';

const ARTICLE_LABEL = '나들이 매거진';

// 매거진 글 → 메인 배너 항목 (기간·순서는 서버가 걸러서 줌). 표지가 없으면 글 속 사진(photoUrl)을 출처와 함께
const toPromotion = (article) => ({
    id: `article-${article.id}`, theme: 'article', label: `${ARTICLE_LABEL} · ${article.cityDisplayName || article.cityName}`,
    title: article.title, description: article.summary, image: article.coverImageUrl || article.photoUrl, imageCredit: article.photoCredit,
    linkLabel: article.itineraryCount > 0 ? `글 읽고 일정 ${article.itineraryCount}개 가져가기` : '글 읽기', path: articlePath(article.id),
});

// 메인 배너에 걸린 매거진 글 (불러오지 못하면 기본 배너만)
const useFeaturedArticles = () => {
    const [items, setItems] = useState([]);
    useEffect(() => {
        let alive = true;
        fetchFeaturedArticles().then((articles) => { if (alive) setItems(articles.map(toPromotion)); }).catch(() => {});
        return () => { alive = false; };
    }, []);
    return items;
};

export default useFeaturedArticles;
