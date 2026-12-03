import React from 'react';
import { Link } from 'react-router-dom';
import useCityArticles from '../article/useCityArticles';
import { ARTICLES_PATH, articlePath } from '../article/articlePaths';

const LINK_COUNT = 2;

// "여행 tip" 안 그 여행지 매거진 글 링크 (글이 없으면 안 보임)
const CityArticleLinks = ({ cityName }) => {
    const articles = useCityArticles(cityName);
    if (articles.length === 0) return null;
    return (
        <nav className="descdiv__articles" aria-label="매거진 글">
            <span>📖 매거진</span>
            {articles.slice(0, LINK_COUNT).map((article) => <Link key={article.id} to={articlePath(article.id)}>{article.title}</Link>)}
            {articles.length > LINK_COUNT && <Link to={`${ARTICLES_PATH}?city=${encodeURIComponent(cityName)}`}>더 보기</Link>}
        </nav>
    );
};

export default CityArticleLinks;
