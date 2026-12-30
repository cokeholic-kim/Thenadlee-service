import React, { useEffect, useState } from 'react';

const ACCEPT_TYPES = 'image/jpeg,image/png,image/webp';

// 고른 사진 미리보기 (올리기 전이라 기기 안의 파일을 바로 보여 줌)
const PickedPhoto = ({ file, disabled, onRemove }) => {
    const [url, setUrl] = useState(null);
    useEffect(() => {
        const created = URL.createObjectURL(file);
        setUrl(created);
        return () => URL.revokeObjectURL(created);
    }, [file]);
    return (
        <li className="album-picker__item">
            {url && <img src={url} alt={file.name} />}
            {!disabled && <button type="button" onClick={onRemove} aria-label={`${file.name} 빼기`}>×</button>}
        </li>
    );
};

const PickButton = ({ compact, disabled, onSelect }) => (
    <label className={`album-picker__button${compact ? ' is-compact' : ''}${disabled ? ' is-disabled' : ''}`}>
        <span className="album-picker__plus" aria-hidden="true">+</span>
        <strong>{compact ? '더 고르기' : '사진 고르기'}</strong>
        {!compact && <span className="album-picker__hint">여러 장을 한 번에 고를 수 있어요</span>}
        <input type="file" accept={ACCEPT_TYPES} multiple disabled={disabled} onChange={onSelect} />
    </label>
);

/** 앨범에 올릴 사진 고르기: 고르기 전에는 큰 버튼, 고른 뒤에는 미리보기 + 더 고르기 */
const AlbumPhotoPicker = ({ files, disabled, onChange }) => {
    const onSelect = (e) => {
        const selected = [...e.target.files];
        // 같은 사진을 뺐다가 다시 고를 수 있게 비움
        e.target.value = '';
        onChange([...files, ...selected]);
    };
    if (files.length === 0) return <PickButton disabled={disabled} onSelect={onSelect} />;
    return (
        <ul className="album-picker" aria-label="고른 사진">
            {files.map((file, index) => (
                <PickedPhoto key={`${file.name}-${file.lastModified}-${index}`} file={file} disabled={disabled}
                    onRemove={() => onChange(files.filter((item) => item !== file))} />
            ))}
            <li className="album-picker__item"><PickButton compact disabled={disabled} onSelect={onSelect} /></li>
        </ul>
    );
};

export default AlbumPhotoPicker;
