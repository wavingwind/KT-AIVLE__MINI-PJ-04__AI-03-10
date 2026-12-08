import { useState } from 'react';
import { useNavigate } from 'react-router';
import Button from '../components/Button';
import Input from '../components/Input';
import SelectButton from '../components/SelectButton';
import generateCoverDataUrl from '../api/bookcoverApi';

const bookCategories = ['장르선택', '소설', '과학', '인문', '역사', '예술', '기타'];
const coverSizes = ['672x1008 (빠른 생성)', '1024x1536 (고해상도)'];
// 1장 ~ 4장 생성 선택 옵션
const candidateCounts = ['1장 생성', '2장 생성', '3장 생성', '4장 생성'];

function BookCreatePage({ onCreateBook, onModifyBook, editBook }) {
  const navigate = useNavigate();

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

  // OpenAI API Key (환경변수 기본값 + 화면 직접 입력 가능)
  const [apiKey, setApiKey] = useState(import.meta.env.VITE_OPENAI_API_KEY || '');

  // 해상도, 장수(1~4장), 후보 목록, 커스텀 프롬프트 state
  const [coverSize, setCoverSize] = useState(coverSizes[0]);
  const [candidateCount, setCandidateCount] = useState(candidateCounts[0]);
  const [candidateUrls, setCandidateUrls] = useState([]);
  const [coverPrompt, setCoverPrompt] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const shouldGenerateCover = coverOption === generateCover;

  const validationErrors = [
    category === bookCategories[0] && '장르를 선택해주세요.',
    !author.trim() && '작가명을 입력해주세요.',
    !title.trim() && '제목을 입력해주세요.',
    !content.trim() && '내용을 입력해주세요.',
    shouldGenerateCover && coverQuality === '품질선택' && '표지 품질을 선택해주세요.',
    shouldGenerateCover && !apiKey.trim() && 'OpenAI API Key를 입력해주세요.',
  ].filter(Boolean);

  const handleCancel = () => {
    if (isEditMode) {
      navigate(`/books/${editBook.id}`);
      return;
    }
    setTitle('');
    setAuthor('');
    setContent('');
    setCoverPrompt('');
    setCandidateUrls([]);
    setShowErrors(false);
  };

  const handleRevertCover = () => {
    setCoverImageUrl(originalCoverUrl);
    setCoverOption(keepCover);
    setCoverQuality('품질선택');
    setCandidateUrls([]);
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
        const selectedSize = coverSize.includes('1024x1536') ? '1024x1536' : '672x1008';
        // '1장 생성', '2장 생성', '3장 생성', '4장 생성'에서 앞 숫자만 파싱
        const count = parseInt(candidateCount, 10) || 1;

        const result = await generateCoverDataUrl({
          apiKey: apiKey.trim(),
          title,
          content,
          category,
          quality: coverQuality,
          size: selectedSize,
          count,
          customPrompt: coverPrompt,
        });

        if (!result) return;

        // 2장 이상 생성 시: 사용자가 후보 중 하나를 고를 수 있도록 저장을 멈추고 대기
        if (Array.isArray(result)) {
          setCandidateUrls(result);
          setCoverImageUrl(result[0]);
          setCoverOption(keepCover);
          alert(`${result.length}장의 표지 후보가 생성됐어요. 마음에 드는 표지를 클릭하고 저장 버튼을 눌러주세요.`);
          return;
        }

        setCandidateUrls([]);
        finalCoverUrl = result;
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
      setIsLoading(false);
    }
  };

  return (
      <div className="flex flex-col gap-8 w-full mx-auto max-lg:px-4 my-8 max-w-[1024px]">
        <div className="flex flex-wrap justify-between gap-4 row-gap-8 items-center">
          <h1 className="text-[32px] font-normal leading-[1.4] tracking-[-0.05em] text-[#222] md:text-[38px]">
            {isEditMode ? '도서 수정' : '도서 등록'}
          </h1>
          <div className="w-fit flex justify-end items-center gap-2">
            <Button icon="cancel" onClick={handleCancel} disabled={isLoading}>취소</Button>
            <Button icon="list" onClick={() => navigate('/')} disabled={isLoading}>목록</Button>
            <Button icon="save" onClick={handleSubmit} disabled={isLoading}>
              {isLoading ? loadingLabel : submitLabel}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 rounded-lg bg-white">
          {/* 왼쪽 입력 영역 */}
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
                  {/* API 키 직접 입력창 (환경변수 키가 없을 때도 입력 가능) */}
                  <Input
                      title="OpenAI API Key"
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-... (.env 미설정 시 직접 입력)"
                      disabled={isLoading}
                  />

                  <SelectButton
                      title="표지 품질"
                      options={['품질선택', 'low', 'medium', 'high']}
                      value={coverQuality}
                      onChange={setCoverQuality}
                      disabled={isLoading}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <SelectButton
                        title="표지 해상도"
                        options={coverSizes}
                        value={coverSize}
                        onChange={setCoverSize}
                        disabled={isLoading}
                    />
                    <SelectButton
                        title="생성 장수"
                        options={candidateCounts}
                        value={candidateCount}
                        onChange={setCandidateCount}
                        disabled={isLoading}
                    />
                  </div>
                  <Input
                      id="coverPrompt"
                      as="textarea"
                      title="표지 프롬프트"
                      value={coverPrompt}
                      onChange={(e) => setCoverPrompt(e.target.value)}
                      placeholder="프롬프트를 입력해주세요. (비워두면 도서 정보로 자동 생성)"
                      style={{ height: '120px' }}
                      disabled={isLoading}
                  />
                </>
            )}
          </div>

          {/* 오른쪽 표지 미리보기 및 다중 후보(1~4장) 선택 영역 */}
          <div className="flex flex-col items-center gap-6 w-full sm:w-[calc(40%-8px)]">
            <div className="w-full aspect-[2/3] shrink-0 border border-dashed border-gray-300 rounded-lg bg-gray-50 flex items-center justify-center overflow-hidden">
              {isLoading ? (
                  <div className="loader">
                    <div>
                      <ul>
                        {[...Array(6)].map((_, i) => (
                            <li key={i}>
                              <svg fill="currentColor" viewBox="0 0 90 120">
                                <path d="M90,0 L90,120 L11,120 C4.92486775,120 0,115.075132 0,109 L0,11 C0,4.92486775 4.92486775,0 11,0 L90,0 Z M71.5,81 L18.5,81 C17.1192881,81 16,82.1192881 16,83.5 C16,84.8254834 17.0315359,85.9100387 18.3356243,85.9946823 L18.5,86 L71.5,86 C72.8807119,86 74,84.8807119 74,83.5 C74,82.1745166 72.9684641,81.0899613 71.6643757,81.0053177 L71.5,81 Z M71.5,57 L18.5,57 C17.1192881,57 16,58.1192881 16,59.5 C16,60.8254834 17.0315359,61.9100387 18.3356243,61.9946823 L18.5,62 L71.5,62 C72.8807119,62 74,60.8807119 74,59.5 C74,58.1192881 72.8807119,57 71.5,57 Z M71.5,33 L18.5,33 C17.1192881,33 16,34.1192881 16,35.5 C16,36.8254834 17.0315359,37.9100387 18.3356243,37.9946823 L18.5,38 L71.5,38 C72.8807119,38 74,36.8807119 74,35.5 C74,34.1192881 72.8807119,33 71.5,33 Z"></path>
                              </svg>
                            </li>
                        ))}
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

            {/* 2~4장 생성 시 나타나는 후보 선택 썸네일 리스트 */}
            {candidateUrls.length > 1 && (
                <div className="w-full flex flex-col gap-2">
              <span className="text-xs font-medium text-gray-600 text-center">
                마음에 드는 표지 후보를 클릭한 뒤 저장하세요:
              </span>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {candidateUrls.map((url, idx) => (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => setCoverImageUrl(url)}
                            className={`w-16 aspect-[2/3] rounded border-2 overflow-hidden transition-all ${
                                coverImageUrl === url
                                    ? 'border-blue-600 scale-105 shadow-md'
                                    : 'border-gray-300 opacity-60 hover:opacity-100'
                            }`}
                        >
                          <img src={url} alt={`후보 ${idx + 1}`} className="w-full h-full object-cover" />
                        </button>
                    ))}
                  </div>
                </div>
            )}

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
