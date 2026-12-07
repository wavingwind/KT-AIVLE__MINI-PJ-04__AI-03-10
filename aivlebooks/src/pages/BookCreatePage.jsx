import { useState } from 'react';
import { useNavigate } from 'react-router'; // updatepage로 이동을 위해 추가
import Button from '../components/Button';
import Input from '../components/Input';
import SelectButton from '../components/SelectButton';
import generateCoverDataUrl from '../api/bookcoverApi';

const API_KEY = import.meta.env.VITE_OPENAI_API_KEY || '';

const BOOK_CATEGORIES = ['장르선택', '소설', '과학', '인문', '역사', '예술', '기타'];

function BookCreatePage({ onCreateBook, onModifyBook, editBook }) {
  const navigate = useNavigate(); // updatepage로 이동을 위해 추가

  const isEditMode = Boolean(editBook);
  const keepCover = isEditMode ? '표지 유지' : '표지 생성 안함';
  const generateCover = isEditMode ? 'AI표지 재생성' : 'AI표지 생성';
  const submitLabel = isEditMode ? '재생성 및 수정' : '저장 및 생성';
  const loadingLabel = isEditMode ? '생성 및 수정 중...' : '생성 및 저장 중...';

  const [title, setTitle] = useState(editBook?.title || '');
  const [author, setAuthor] = useState(editBook?.author || '');
  const [category, setCategory] = useState(editBook?.category || BOOK_CATEGORIES[0]);
  const [content, setContent] = useState(editBook?.content || '');
  const [originalCoverUrl] = useState(editBook?.coverImageUrl || '');
  const [coverImageUrl, setCoverImageUrl] = useState(originalCoverUrl);
  const [coverQuality, setCoverQuality] = useState('품질선택');
  const [coverOption, setCoverOption] = useState(keepCover);
  const [isLoading, setIsLoading] = useState(false); //사용자 편의성을 위한 로딩
  const [showErrors, setShowErrors] = useState(false);
  const shouldGenerateCover = coverOption === generateCover;
  const validationErrors = [
    category === BOOK_CATEGORIES[0] && '장르를 선택해주세요.',
    !author.trim() && '작가명을 입력해주세요.',
    !title.trim() && '제목을 입력해주세요.',
    !content.trim() && '내용을 입력해주세요.',
    shouldGenerateCover && coverQuality === '품질선택' && '표지 품질을 선택해주세요.',
    shouldGenerateCover && !API_KEY.trim() && '환경변수에 OpenAI API Key를 입력해주세요.',
  ].filter(Boolean);

  const handleCancel = () => {
    if (isEditMode) {
      navigate(`/books/${editBook.id}`); // 수정 중 취소하면 다시 상세페이지로
      return;
    }
    setTitle('');
    setAuthor('');
    setContent('');
    setShowErrors(false);
  };

  const handleRevertCover = () => {
    setCoverImageUrl(originalCoverUrl);
    setCoverOption(keepCover);
    setCoverQuality('품질선택');
  };

  const handleSubmit = async () => {
    if (isLoading) return;

    if (validationErrors.length > 0) {
      setShowErrors(true);
      return;
    }

    setShowErrors(false);

    try {
      setIsLoading(true);
      let finalCoverUrl = coverImageUrl;

      if (shouldGenerateCover) {
        finalCoverUrl = await generateCoverDataUrl({
          apiKey: API_KEY.trim(),
          title,
          content,
          category,
          quality: coverQuality,
        });

        if (!finalCoverUrl) return;

        setCoverImageUrl(finalCoverUrl);
        if (isEditMode) {
          setCoverOption(keepCover);
          setCoverQuality('품질선택');
        }
      }

      const bookData = {
        title,
        author,
        category,
        content,
        coverImageUrl: finalCoverUrl,
      };

      if (isEditMode) {
        await onModifyBook(editBook.id, bookData);
        alert('도서 정보가 수정되었습니다!');
        return;
      }

      const created = await onCreateBook(bookData);
      if (created?.id) {
        alert('새 도서가 db.json에 저장되었습니다!');
        navigate(`/books/${created.id}/update`);
      }
    } catch (error) {
      console.error(error);
      alert(isEditMode ? '도서 수정 중 오류가 발생했습니다.' : error.message || '도서 등록 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false); //성공/실패 여부와 관계없이 끝나면 로딩 OFF
    }
  };
  return (
    <div className="flex flex-col gap-8 w-full mx-auto max-lg:px-4 my-8 max-w-[1024px]">
      <div className="flex justify-between">
        <h1 className="text-2xl font-bold w-fit">{isEditMode ? '도서 수정' : '도서 등록'}</h1>
        <div className="w-fit flex justify-end items-center gap-2">
          <Button icon="cancel" onClick={handleCancel} disabled={isLoading}>취소</Button>  {/* 각 버튼 이미지 생성 로딩시 버튼 비활성화를 위해 disabled추가*/}
          <Button icon="list" onClick={() => navigate('/')} disabled={isLoading}>목록</Button>
          <Button icon="save" onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? loadingLabel : submitLabel}
          </Button>

        </div>
      </div>

      <div className="flex flex-wrap gap-4 rounded-lg bg-white">
        <div className="flex flex-col gap-4 w-full sm:w-[calc(60%-8px)]">
          <SelectButton
            title="장르"
            options={BOOK_CATEGORIES}
            value={category}
            onChange={setCategory}
            placeholder="장르 선택"
            disabled={isLoading}
          />
          <Input
            title="작가명"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="작가 이름을 입력하세요."
            disabled={isLoading}
          />

          <Input
            title="제목"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="도서 제목을 입력하세요."
            disabled={isLoading}
          />

          <Input
            as="textarea"
            title="내용"
            row={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="도서의 내용을 입력하세요."
            disabled={isLoading}
          />

          <SelectButton
            title="표지 선택"
            options={[keepCover, generateCover]}
            value={coverOption}
            onChange={(value) => {
              setCoverOption(value);
            }}
            disabled={isLoading}
          />
          {shouldGenerateCover && (
            <SelectButton
              title="표지 품질"
              options={['품질선택', 'low', 'medium', 'high']}
              value={coverQuality}
              onChange={setCoverQuality}
              disabled={!shouldGenerateCover || isLoading}
            />
          )}
        </div>

        <div className="flex flex-col items-center gap-6 w-full sm:w-[calc(40%-8px)]">
          <div className="w-full aspect-[2/3] shrink-0 border border-dashed border-gray-300 rounded-lg bg-gray-50 flex items-center justify-center overflow-hidden">
            {isLoading ? (
              <div className="flex flex-col items-center gap-2 text-blue-600">
                <div className="w-7 h-7 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-medium text-gray-600">표지 생성 중...</span>
              </div>
            ) : coverImageUrl ? (
              <img
                src={coverImageUrl}
                alt="생성된 도서 표지"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm text-gray-400 text-center px-2">
                표지 없음
              </span>
            )}
          </div>
          <div className="flex flex-col gap-3">
            {isEditMode && coverImageUrl !== originalCoverUrl && (
              <Button onClick={handleRevertCover} disabled={isLoading}>표지 수정 취소</Button>
            )}
          </div>
        </div>

        {showErrors && validationErrors.length > 0 && (
          <div role="alert" className="mt-3 text-sm text-red-700">
            <ul className="list-disc space-y-1 pl-5">
              {validationErrors.map((message) => <li key={message}>{message}</li>)}
            </ul>
          </div>
        )}


      </div>
    </div>
  );
}

export default BookCreatePage;
