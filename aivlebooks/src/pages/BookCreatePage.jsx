import { useState } from 'react';
import { useNavigate } from 'react-router'; // updatepage로 이동을 위해 추가
import Button from '../components/Button';
import Input from '../components/Input';
import SelectButton from '../components/SelectButton';
import generateCoverDataUrl from '../api/bookcoverApi';

const apiKey = import.meta.env.VITE_OPENAI_API_KEY || '';

const bookCategories = ['장르선택', '소설', '과학', '인문', '역사', '예술', '기타'];

function BookCreatePage({ onCreateBook, onModifyBook, editBook }) {
  const navigate = useNavigate(); // updatepage로 이동을 위해 추가

  const isEditMode = Boolean(editBook);
  const keepCover = isEditMode ? '표지 유지' : '표지 생성 안함';
  const generateCover = isEditMode ? 'AI표지 재생성' : 'AI표지 생성';
  const submitLabel = isEditMode ? '재생성 및 수정' : '저장 및 생성';
  const loadingLabel = isEditMode ? '생성 및 수정 중...' : '생성 및 저장 중...';

  const [title, setTitle] = useState(editBook?.title || '');
  const [author, setAuthor] = useState(editBook?.author || '');
  const [category, setCategory] = useState(editBook?.category || bookCategories[0]);
  const [content, setContent] = useState(editBook?.content || '');
  const [originalCoverUrl] = useState(editBook?.coverImageUrl || '');
  const [coverImageUrl, setCoverImageUrl] = useState(originalCoverUrl);
  const [coverQuality, setCoverQuality] = useState('품질선택');
  const [coverOption, setCoverOption] = useState(keepCover);
  const [isLoading, setIsLoading] = useState(false); //사용자 편의성을 위한 로딩
  const [showErrors, setShowErrors] = useState(false);
  const shouldGenerateCover = coverOption === generateCover;
  const validationErrors = [
    category === bookCategories[0] && '장르를 선택해주세요.',
    !author.trim() && '작가명을 입력해주세요.',
    !title.trim() && '제목을 입력해주세요.',
    !content.trim() && '내용을 입력해주세요.',
    shouldGenerateCover && coverQuality === '품질선택' && '표지 품질을 선택해주세요.',
    shouldGenerateCover && !apiKey.trim() && '환경변수에 OpenAI API Key를 입력해주세요.',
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
          apiKey: apiKey.trim(),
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
      <div className="flex flex-wrap justify-between gap-4 row-gap-8 items-center">
        <h1 className="text-[32px] font-normal leading-[1.4] tracking-[-0.05em] text-[#222] md:text-[38px]">{isEditMode ? '도서 수정' : '도서 등록'}</h1>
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
            options={bookCategories}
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
            <>
              <SelectButton
                title="표지 품질"
                options={['품질선택', 'low', 'medium', 'high']}
                value={coverQuality}
                onChange={setCoverQuality}
                disabled={isLoading}
              />
              <Input
                id="coverPrompt"
                as="textarea"
                title="표지 프롬프트"
                placeholder="프롬프트를 입력해주세요."
                style={{ height: '120px' }}
                disabled={isLoading}
              />
            </>
          )}
        </div>

        <div className="flex flex-col items-center gap-6 w-full sm:w-[calc(40%-8px)]">
          <div className="w-full aspect-[2/3] shrink-0 border border-dashed border-gray-300 rounded-lg bg-gray-50 flex items-center justify-center overflow-hidden">
            {isLoading ? (
              <div class="loader">
                <div>
                  <ul>
                    <li>
                      <svg fill="currentColor" viewBox="0 0 90 120">
                        <path d="M90,0 L90,120 L11,120 C4.92486775,120 0,115.075132 0,109 L0,11 C0,4.92486775 4.92486775,0 11,0 L90,0 Z M71.5,81 L18.5,81 C17.1192881,81 16,82.1192881 16,83.5 C16,84.8254834 17.0315359,85.9100387 18.3356243,85.9946823 L18.5,86 L71.5,86 C72.8807119,86 74,84.8807119 74,83.5 C74,82.1745166 72.9684641,81.0899613 71.6643757,81.0053177 L71.5,81 Z M71.5,57 L18.5,57 C17.1192881,57 16,58.1192881 16,59.5 C16,60.8254834 17.0315359,61.9100387 18.3356243,61.9946823 L18.5,62 L71.5,62 C72.8807119,62 74,60.8807119 74,59.5 C74,58.1192881 72.8807119,57 71.5,57 Z M71.5,33 L18.5,33 C17.1192881,33 16,34.1192881 16,35.5 C16,36.8254834 17.0315359,37.9100387 18.3356243,37.9946823 L18.5,38 L71.5,38 C72.8807119,38 74,36.8807119 74,35.5 C74,34.1192881 72.8807119,33 71.5,33 Z"></path>
                      </svg>
                    </li>
                    <li>
                      <svg fill="currentColor" viewBox="0 0 90 120">
                        <path d="M90,0 L90,120 L11,120 C4.92486775,120 0,115.075132 0,109 L0,11 C0,4.92486775 4.92486775,0 11,0 L90,0 Z M71.5,81 L18.5,81 C17.1192881,81 16,82.1192881 16,83.5 C16,84.8254834 17.0315359,85.9100387 18.3356243,85.9946823 L18.5,86 L71.5,86 C72.8807119,86 74,84.8807119 74,83.5 C74,82.1745166 72.9684641,81.0899613 71.6643757,81.0053177 L71.5,81 Z M71.5,57 L18.5,57 C17.1192881,57 16,58.1192881 16,59.5 C16,60.8254834 17.0315359,61.9100387 18.3356243,61.9946823 L18.5,62 L71.5,62 C72.8807119,62 74,60.8807119 74,59.5 C74,58.1192881 72.8807119,57 71.5,57 Z M71.5,33 L18.5,33 C17.1192881,33 16,34.1192881 16,35.5 C16,36.8254834 17.0315359,37.9100387 18.3356243,37.9946823 L18.5,38 L71.5,38 C72.8807119,38 74,36.8807119 74,35.5 C74,34.1192881 72.8807119,33 71.5,33 Z"></path>
                      </svg>
                    </li>
                    <li>
                      <svg fill="currentColor" viewBox="0 0 90 120">
                        <path d="M90,0 L90,120 L11,120 C4.92486775,120 0,115.075132 0,109 L0,11 C0,4.92486775 4.92486775,0 11,0 L90,0 Z M71.5,81 L18.5,81 C17.1192881,81 16,82.1192881 16,83.5 C16,84.8254834 17.0315359,85.9100387 18.3356243,85.9946823 L18.5,86 L71.5,86 C72.8807119,86 74,84.8807119 74,83.5 C74,82.1745166 72.9684641,81.0899613 71.6643757,81.0053177 L71.5,81 Z M71.5,57 L18.5,57 C17.1192881,57 16,58.1192881 16,59.5 C16,60.8254834 17.0315359,61.9100387 18.3356243,61.9946823 L18.5,62 L71.5,62 C72.8807119,62 74,60.8807119 74,59.5 C74,58.1192881 72.8807119,57 71.5,57 Z M71.5,33 L18.5,33 C17.1192881,33 16,34.1192881 16,35.5 C16,36.8254834 17.0315359,37.9100387 18.3356243,37.9946823 L18.5,38 L71.5,38 C72.8807119,38 74,36.8807119 74,35.5 C74,34.1192881 72.8807119,33 71.5,33 Z"></path>
                      </svg>
                    </li>
                    <li>
                      <svg fill="currentColor" viewBox="0 0 90 120">
                        <path d="M90,0 L90,120 L11,120 C4.92486775,120 0,115.075132 0,109 L0,11 C0,4.92486775 4.92486775,0 11,0 L90,0 Z M71.5,81 L18.5,81 C17.1192881,81 16,82.1192881 16,83.5 C16,84.8254834 17.0315359,85.9100387 18.3356243,85.9946823 L18.5,86 L71.5,86 C72.8807119,86 74,84.8807119 74,83.5 C74,82.1745166 72.9684641,81.0899613 71.6643757,81.0053177 L71.5,81 Z M71.5,57 L18.5,57 C17.1192881,57 16,58.1192881 16,59.5 C16,60.8254834 17.0315359,61.9100387 18.3356243,61.9946823 L18.5,62 L71.5,62 C72.8807119,62 74,60.8807119 74,59.5 C74,58.1192881 72.8807119,57 71.5,57 Z M71.5,33 L18.5,33 C17.1192881,33 16,34.1192881 16,35.5 C16,36.8254834 17.0315359,37.9100387 18.3356243,37.9946823 L18.5,38 L71.5,38 C72.8807119,38 74,36.8807119 74,35.5 C74,34.1192881 72.8807119,33 71.5,33 Z"></path>
                      </svg>
                    </li>
                    <li>
                      <svg fill="currentColor" viewBox="0 0 90 120">
                        <path d="M90,0 L90,120 L11,120 C4.92486775,120 0,115.075132 0,109 L0,11 C0,4.92486775 4.92486775,0 11,0 L90,0 Z M71.5,81 L18.5,81 C17.1192881,81 16,82.1192881 16,83.5 C16,84.8254834 17.0315359,85.9100387 18.3356243,85.9946823 L18.5,86 L71.5,86 C72.8807119,86 74,84.8807119 74,83.5 C74,82.1745166 72.9684641,81.0899613 71.6643757,81.0053177 L71.5,81 Z M71.5,57 L18.5,57 C17.1192881,57 16,58.1192881 16,59.5 C16,60.8254834 17.0315359,61.9100387 18.3356243,61.9946823 L18.5,62 L71.5,62 C72.8807119,62 74,60.8807119 74,59.5 C74,58.1192881 72.8807119,57 71.5,57 Z M71.5,33 L18.5,33 C17.1192881,33 16,34.1192881 16,35.5 C16,36.8254834 17.0315359,37.9100387 18.3356243,37.9946823 L18.5,38 L71.5,38 C72.8807119,38 74,36.8807119 74,35.5 C74,34.1192881 72.8807119,33 71.5,33 Z"></path>
                      </svg>
                    </li>
                    <li>
                      <svg fill="currentColor" viewBox="0 0 90 120">
                        <path d="M90,0 L90,120 L11,120 C4.92486775,120 0,115.075132 0,109 L0,11 C0,4.92486775 4.92486775,0 11,0 L90,0 Z M71.5,81 L18.5,81 C17.1192881,81 16,82.1192881 16,83.5 C16,84.8254834 17.0315359,85.9100387 18.3356243,85.9946823 L18.5,86 L71.5,86 C72.8807119,86 74,84.8807119 74,83.5 C74,82.1745166 72.9684641,81.0899613 71.6643757,81.0053177 L71.5,81 Z M71.5,57 L18.5,57 C17.1192881,57 16,58.1192881 16,59.5 C16,60.8254834 17.0315359,61.9100387 18.3356243,61.9946823 L18.5,62 L71.5,62 C72.8807119,62 74,60.8807119 74,59.5 C74,58.1192881 72.8807119,57 71.5,57 Z M71.5,33 L18.5,33 C17.1192881,33 16,34.1192881 16,35.5 C16,36.8254834 17.0315359,37.9100387 18.3356243,37.9946823 L18.5,38 L71.5,38 C72.8807119,38 74,36.8807119 74,35.5 C74,34.1192881 72.8807119,33 71.5,33 Z"></path>
                      </svg>
                    </li>
                  </ul>
                </div>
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
