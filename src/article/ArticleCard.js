import React from 'react';
import { Link } from 'react-router-dom';
import { articlePath } from './articlePaths';

// 매거진 글 카드 (목록·같은 여행지 다른 글)
const ArticleCard = ({ article }) => (
    <li className="article-card">
        <Link to={articlePath(article.id)}>
            <div className="article-card__cover">
                {article.coverImageUrl ? <img src={article.coverImageUrl} alt={`${article.title} 대표 사진`} loading="lazy" /> : <span aria-hidden="true">📖</span>}
            </div>
            <div className="article-card__body">
                <span className="article-card__city">{article.cityDisplayName || article.cityName}</span>
                <strong>{article.title}</strong>
                {article.summary && <p>{article.summary}</p>}
                <span className="article-card__meta">
                    {article.authorNickName && `에디터 ${article.authorNickName}`}
                    {article.itineraryCount > 0 && ` · 일정 ${article.itineraryCount}개`}
                </span>
            </div>
        </Link>
    </li>
);

export default ArticleCard;
