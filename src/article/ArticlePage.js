import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import { fetchArticle } from '../api/articleApi';
import { isNotFoundError } from '../util/apiError';
import usePageMeta from '../seo/usePageMeta';
import { articlePageMeta, PAGE_META } from '../seo/pageMeta';
import { editorPath } from '../editor/editorPaths';
import ArticleBlocks from './ArticleBlocks';
import ArticleCard from './ArticleCard';
import ArticleShare from './ArticleShare';
import { ARTICLES_PATH, articlePath } from './articlePaths';
import './Article.scss';

const STATUS_NOTES = { DRAFT: '임시 저장 글이에요. 공개하기 전이라 작성자와 관리자만 볼 수 있어요.', HIDDEN: '관리자가 숨긴 글이에요. 다른 사람에게는 보이지 않아요.' };

const useArticle = (id) => {
    const [state, setState] = useState({ data: null, failed: false, notFound: false });
    useEffect(() => {
        setState({ data: null, failed: false, notFound: false });
        fetchArticle(id).then((data) => setState({ data, failed: false, notFound: false }))
            .catch((error) => setState({ data: null, failed: true, notFound: isNotFoundError(error) }));
    }, [id]);
    return state;
};

const ArticleHeader = ({ data }) => {
    const { article } = data;
    return (
        <div className="article-page__header">
            {STATUS_NOTES[data.status] && <p className="article-page__status">{STATUS_NOTES[data.status]} {data.canEdit && <Link to={`/admin/articles/${article.id}`}>고치기</Link>}</p>}
            <Link className="article-page__city" to={`${ARTICLES_PATH}?city=${encodeURIComponent(article.cityName)}`}>{article.cityDisplayName || article.cityName}</Link>
            <h1>{article.title}</h1>
            {article.summary && <p className="article-page__summary">{article.summary}</p>}
            <p className="article-page__byline">
                {article.authorNickName && (article.editorProfileId ? <Link to={editorPath(article.editorProfileId)}>에디터 {article.authorNickName}</Link> : <span>에디터 {article.authorNickName}</span>)}
                {article.publishedAt && <span> · {article.publishedAt}</span>}
                {data.canEdit && data.status === 'PUBLISHED' && <> · <Link to={`/admin/articles/${article.id}`}>고치기</Link></>}
            </p>
            {article.coverImageUrl && <img className="article-page__cover" src={article.coverImageUrl} alt={`${article.title} 대표 사진`} />}
        </div>
    );
};

const ArticleBody = ({ data }) => (
    <article className="article-page">
        <ArticleHeader data={data} />
        <div className="article-page__content"><ArticleBlocks blocks={data.blocks} /></div>
        <ArticleShare data={data} />
        <div className="article-page__cta">
            <Link to={`/map/${data.article.cityName}`}>{data.article.cityDisplayName || data.article.cityName} 일정 직접 만들기</Link>
            <Link to={ARTICLES_PATH}>매거진 다른 글 보기</Link>
        </div>
        {data.related.length > 0 && (
            <section className="article-page__related">
                <h2>같은 여행지 다른 글</h2>
                <ul className="article-grid">{data.related.map((item) => <ArticleCard key={item.id} article={item} />)}</ul>
            </section>
        )}
    </article>
);

// 매거진 글 페이지 (/articles/:id): 공개 글은 누구나, 임시 저장·숨긴 글은 작성자·관리자만 (서버가 확인, 그 밖에는 404)
const ArticlePage = () => {
    const { id } = useParams();
    const { data, failed, notFound } = useArticle(id);
    usePageMeta(data ? articlePageMeta(data) : notFound ? { ...PAGE_META.notFound, path: articlePath(id) } : null);
    return (
        <PageLayout>
            {!data && !failed && <p className="article-list__message">불러오는 중…</p>}
            {notFound && <div className="article-page"><h1>글을 찾을 수 없어요</h1><p>지워졌거나 아직 공개되지 않은 글이에요.</p><Link to={ARTICLES_PATH}>매거진으로 가기</Link></div>}
            {failed && !notFound && <p className="article-list__message">글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
            {data && <ArticleBody data={data} />}
        </PageLayout>
    );
};

export default ArticlePage;
