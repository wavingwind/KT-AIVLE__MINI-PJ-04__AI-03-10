import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import 'swiper/css/pagination';
import Button from '../components/Button';
import Input from '../components/Input';
import SelectButton from '../components/SelectButton';
import generateCoverDataUrl from '../api/bookcoverApi';

const bookCategories = ['장르선택', '소설', '과학', '인문', '역사', '예술', '기타'];
const coverSizes = ['672x1008 (빠른 생성)', '1024x1536 (고해상도)'];
// 1장 ~ 4장 생성 선택 옵션
const candidateCounts = ['1장 생성', '2장 생성', '3장 생성', '4장 생성'];

function BookCreatePage({ 
  onCreateBook, 
  onModifyBook,
  onSavePrompt, // ← 추가 12/9
  editBook, 
  initialCandidateUrls = [], 
  onCoverCandidatesChange 
}) {
  const navigate = useNavigate();

  const isEditMode = Boolean(editBook);
  const keepCover = isEditMode ? '표지 유지' : '표지 생성 안함';
  const generateCover = isEditMode ? 'AI표지 재생성' : 'AI표지 생성';
  const submitLabel = isEditMode ? '재생성 및 수정' : '저장 및 생성';
  const loadingLabel = isEditMode ? '생성 및 수정 중...' : '생성 및 저장 중...';
  const previewSaveLabel = isEditMode ? '표지 수정' : '도서 저장';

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
  const [candidateUrls, setCandidateUrls] = useState(initialCandidateUrls);
  const [selectedCandidateIndex, setSelectedCandidateIndex] = useState(() => initialCandidateUrls.indexOf(originalCoverUrl));
  const [coverPrompt, setCoverPrompt] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [isCoverPreviewOpen, setIsCoverPreviewOpen] = useState(false);
  const [coverPreviewMessage, setCoverPreviewMessage] = useState('');
  const [createdBookId, setCreatedBookId] = useState(null);
  const shouldGenerateCover = coverOption === generateCover;
  const isGeneratingCover = isLoading && shouldGenerateCover;
  const isCoverChanged = isEditMode && coverImageUrl !== (editBook.coverImageUrl || '');

  const validationErrors = [
    category === bookCategories[0] && '장르를 선택해주세요.',
    !author.trim() && '작가명을 입력해주세요.',
    !title.trim() && '제목을 입력해주세요.',
    !content.trim() && '내용을 입력해주세요.',
    shouldGenerateCover && coverQuality === '품질선택' && '표지 품질을 선택해주세요.',
    shouldGenerateCover && !apiKey.trim() && 'OpenAI API Key를 입력해주세요.',
  ].filter(Boolean);

  useEffect(() => {
    if (createdBookId !== null && !isCoverPreviewOpen) {
      navigate(`/books/${createdBookId}/update`);
    }
  }, [createdBookId, isCoverPreviewOpen, navigate]);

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
    setCoverPreviewMessage('');
  };

  const handleRevertCover = () => {
    setCoverImageUrl(originalCoverUrl);
    setCoverOption(keepCover);
    setCoverQuality('품질선택');
    setCandidateUrls([]);
    onCoverCandidatesChange(editBook.id, []);
    setCoverPreviewMessage('');
  };

  const handleSaveCover = async () => {
    if (isLoading || shouldGenerateCover || !isCoverChanged) return;

    setIsLoading(true);
    setCoverPreviewMessage('');
    try {
      const updated = await onModifyBook(editBook.id, { coverImageUrl });
      if (updated) {
        onCoverCandidatesChange(editBook.id, candidateUrls);
        setCoverPreviewMessage('표지가 수정되었습니다.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (isLoading) return;

    if (validationErrors.length > 0) {
      setIsCoverPreviewOpen(false);
      alert(validationErrors.join('\n'));
      return;
    }

    setCoverPreviewMessage('');

    try {
      setIsLoading(true);
      setIsCoverPreviewOpen(true);
      let finalCoverUrl = coverImageUrl;
      let finalCandidateUrls = candidateUrls;

      if (shouldGenerateCover) {
        const selectedSize = coverSize.includes('1024x1536') ? '1024x1536' : '672x1008';
        // '1장 생성', '2장 생성', '3장 생성', '4장 생성'에서 앞 숫자만 파싱
        const count = parseInt(candidateCount, 10) || 1;

        const result = await generateCoverDataUrl({
          apiKey: apiKey.trim(),
          title,
          author, // author 추가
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
          setSelectedCandidateIndex(0);
          setCoverImageUrl(result[0]);
          setCoverOption(keepCover);
          setCoverPreviewMessage(`${result.length}장의 후보 중 표지를 선택하고 ${previewSaveLabel}을 누르세요.`);
          return;
        }

        setCandidateUrls([]);
        finalCandidateUrls = [];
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
        const updated = await onModifyBook(editBook.id, bookData);
        if (updated) {
          onCoverCandidatesChange(editBook.id, finalCandidateUrls);
          if (coverPrompt.trim()) {
            await onSavePrompt?.(coverPrompt, title); // ← 수정 시 프롬프트 저장 12/9
          }
          setCoverPreviewMessage('도서 정보가 수정되었습니다.');
        }
        return;
      }

      const created = await onCreateBook(bookData);
      if (created?.id) {
        onCoverCandidatesChange(created.id, finalCandidateUrls);
        if (coverPrompt.trim()) {
          await onSavePrompt?.(coverPrompt, title); // ← 신규 등록 시 프롬프트 저장
        }
        setCreatedBookId(created.id);
        setCoverPreviewMessage('새 도서가 저장되었습니다.');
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
        </div>
      </div>

      <div className="flex flex-wrap gap-4 rounded-lg">
        <div className="flex flex-col gap-4 w-[calc(50%-8px)]">
          <div className="flex flex-col gap-4 w-full">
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



          </div>
        </div>

        <div className="flex flex-col gap-4 w-[calc(50%-8px)]">
          <SelectButton
            title="표지 선택"
            options={[keepCover, generateCover]}
            value={coverOption}
            onChange={(value) => {
              setCoverOption(value);
            }}
            disabled={isLoading}
          />


          {/* API 키 직접 입력창 (환경변수 키가 없을 때도 입력 가능) */}
          <Input
            title="OpenAI API Key"
            type="password"
            value={shouldGenerateCover ? apiKey : ''}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-... (.env 미설정 시 직접 입력)"
            disabled={!shouldGenerateCover || isLoading}
          />

          <SelectButton
            title="표지 품질"
            options={['품질선택', 'low', 'medium', 'high']}
            value={coverQuality}
            onChange={setCoverQuality}
            disabled={!shouldGenerateCover || isLoading}
          />
          <SelectButton
            title="표지 해상도"
            options={coverSizes}
            value={coverSize}
            onChange={setCoverSize}
            disabled={!shouldGenerateCover || isLoading}
          />
          <SelectButton
            title="생성 장수"
            options={candidateCounts}
            value={candidateCount}
            onChange={setCandidateCount}
            disabled={!shouldGenerateCover || isLoading}
          />

          <Input
            id="coverPrompt"
            as="textarea"
            title="표지 프롬프트"
            value={coverPrompt}
            onChange={(e) => setCoverPrompt(e.target.value)}
            placeholder="프롬프트를 입력해주세요. (비워두면 도서 정보로 자동 생성)"
            style={{ height: '120px' }}
            disabled={!shouldGenerateCover || isLoading}
          />
        </div>
        <div className="w-full flex justify-end items-center gap-2">
          <Button onClick={() => setIsCoverPreviewOpen(true)} disabled={!coverImageUrl && !isGeneratingCover}>
            표지 미리보기
          </Button>
          <Button icon="save" onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? loadingLabel : submitLabel}
          </Button>
        </div>
      </div>

      {isCoverPreviewOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsCoverPreviewOpen(false);
          }}
        >
          <div className="flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-medium text-[#222]">표지 미리보기</h2>
              <Button onClick={() => setIsCoverPreviewOpen(false)}>닫기</Button>
            </div>

            <div className="flex min-h-[220px] items-center justify-center rounded-lg bg-gray-50 p-3">
              {isGeneratingCover ? (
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
              ) : candidateUrls.length > 1 && createdBookId === null ? (
                <Swiper
                  modules={[Pagination]}
                  slidesPerView={1}
                  initialSlide={Math.max(0, selectedCandidateIndex)}
                  pagination={{
                    clickable: true,
                    renderBullet: (index, className) => (
                      `<button type="button" class="${className} text-sm font-medium text-[#315650] [&.swiper-pagination-bullet-active]:text-white">${index + 1}</button>`
                    ),
                  }}
                  className="w-full min-w-0 !pb-11"
                  style={{
                    '--swiper-pagination-color': '#176f68',
                    '--swiper-pagination-bullet-size': '32px',
                    '--swiper-pagination-bullet-inactive-color': '#e4f1ee',
                    '--swiper-pagination-bullet-inactive-opacity': '1',
                    '--swiper-pagination-bottom': '0px',
                  }}
                >
                  {candidateUrls.map((url, index) => (
                    <SwiperSlide key={index}>
                      {({ isActive }) => (
                        <label className="flex cursor-pointer flex-col items-center gap-3">
                          <img
                            src={url}
                            alt={`${index + 1}번 도서 표지`}
                            draggable={false}
                            className="max-h-[62dvh] w-full object-contain"
                          />
                          <span className="flex items-center gap-2 text-sm font-medium text-[#315650]">
                            <input
                              type="radio"
                              name="coverSelection"
                              value={index + 1}
                              checked={selectedCandidateIndex === index}
                              onChange={() => {
                                setSelectedCandidateIndex(index);
                                setCoverImageUrl(url);
                                setCoverPreviewMessage(`${previewSaveLabel}을 누르면 선택한 표지가 저장됩니다.`);
                              }}
                              disabled={!isActive || isLoading}
                              className="size-4 accent-[#176f68]"
                            />
                            {index + 1}번 표지 선택
                          </span>
                        </label>
                      )}
                    </SwiperSlide>
                  ))}
                </Swiper>
              ) : coverImageUrl ? (
                <img
                  src={coverImageUrl}
                  alt="도서 표지"
                  className="max-h-[62dvh] w-full object-contain"
                />
              ) : (
                <span className="text-center text-sm text-gray-600">표지 없음</span>
              )}
            </div>

            {coverPreviewMessage && (
              <p role="status" className="text-center text-sm text-gray-600">{coverPreviewMessage}</p>
            )}
            {(isEditMode || (candidateUrls.length > 1 && createdBookId === null)) && (
              <div className="flex flex-wrap justify-end gap-2">
                {isEditMode && coverImageUrl !== originalCoverUrl && (
                  <Button onClick={handleRevertCover} disabled={isLoading}>표지 수정 취소</Button>
                )}
                <Button
                  icon="save"
                  onClick={isEditMode ? handleSaveCover : handleSubmit}
                  disabled={isLoading || shouldGenerateCover || (isEditMode && !isCoverChanged)}
                >
                  {previewSaveLabel}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default BookCreatePage;
