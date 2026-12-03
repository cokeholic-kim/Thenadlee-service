import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import { adminApi } from '../api/adminApi';
import { getApiErrorMessage } from '../util/apiError';
import { toastError } from '../ui/feedback';
import { isAdmin } from './roles';
import { STATUS_LABELS } from './articleBlocks';

const ArticleRow = ({ item }) => (
    <tr className={item.status === 'PUBLISHED' ? '' : 'is-muted'}>
        <td>{item.featured && <span className="admin-badge">메인</span>} <Link to={`/admin/articles/${item.article.id}`}>{item.article.title}</Link></td>
        <td>{item.article.cityDisplayName || item.article.cityName}</td>
        <td>{item.article.authorNickName || '(탈퇴)'}</td>
        <td>{STATUS_LABELS[item.status]}</td>
        <td>{item.article.itineraryCount}개</td>
        <td>{item.viewCount}</td>
        <td className="admin-table__actions">
            <Link className="admin-button" to={`/articles/${item.article.id}`} target="_blank">보기</Link>
            <Link className="admin-button" to={`/admin/articles/${item.article.id}`}>편집</Link>
        </td>
    </tr>
);

const ArticleListPanel = () => {
    const admin = isAdmin(useSelector((state) => state.logincheck.user?.role));
    const [items, setItems] = useState(null);
    useEffect(() => {
        adminApi.listArticles().then(setItems).catch((error) => toastError(getApiErrorMessage(error)));
    }, []);
    return (
        <>
            <div className="admin__toolbar">
                <p>{admin ? '모든 에디터의 글이 보여요. 메인 배너 노출은 글 편집 화면 아래에서 정해요.' : '내가 쓴 글만 보여요. 담당 여행지에 대해서만 쓸 수 있어요.'}</p>
                <Link className="admin-button is-primary" to="/admin/articles/new">새 글 쓰기</Link>
            </div>
            {items === null && <p>불러오는 중…</p>}
            {items?.length === 0 && <p className="admin__hint">아직 쓴 글이 없어요. 여행 정보와 공개 일정을 묶어 첫 글을 써 보세요.</p>}
            {items?.length > 0 && (
                <table className="admin-table">
                    <thead><tr><th>제목</th><th>여행지</th><th>에디터</th><th>상태</th><th>일정</th><th>조회</th><th></th></tr></thead>
                    <tbody>{items.map((item) => <ArticleRow key={item.article.id} item={item} />)}</tbody>
                </table>
            )}
        </>
    );
};

// 에디터·관리자: 나들이 매거진 글 목록
const AdminArticles = () => <AdminLayout title="나들이 매거진"><ArticleListPanel /></AdminLayout>;

export default AdminArticles;
