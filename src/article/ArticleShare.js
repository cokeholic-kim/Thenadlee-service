import React from 'react';
import { isKakaoShareAvailable, shareArticle } from '../share/kakaoShare';
import { toast, toastError } from '../ui/feedback';
import { trackEvent } from '../analytics/analytics';
import { articlePath } from './articlePaths';

const copyLink = async (url) => {
    try {
        await navigator.clipboard.writeText(url);
        trackEvent('share', { method: 'copy_link' });
        toast('링크를 복사했어요.');
    } catch (error) {
        toastError('링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요.');
    }
};

// 공개 글만 공유 버튼 표시 (임시 저장·숨긴 글은 다른 사람이 열 수 없음)
const ArticleShare = ({ data }) => {
    if (data.status !== 'PUBLISHED') return null;
    const { article } = data;
    const path = articlePath(article.id);
    const onKakao = () => shareArticle({ title: article.title, description: article.summary || article.cityDisplayName || '', path, imageUrl: article.coverImageUrl })
        .catch((error) => toastError(error.message));
    return (
        <div className="article-share">
            {isKakaoShareAvailable() && <button type="button" className="article-share__kakao" onClick={onKakao}>카카오톡 공유</button>}
            <button type="button" onClick={() => copyLink(`${window.location.origin}${path}`)}>링크 복사</button>
        </div>
    );
};

export default ArticleShare;
