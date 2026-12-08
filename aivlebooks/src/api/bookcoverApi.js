async function generateCoverDataUrl({
                                      apiKey,
                                      title,
                                      content,
                                      category,
                                      quality = 'low',
                                      size = '672x1008', // 소문자 x 필수!
                                      count = 1, // 생성 장수 (1~4장)
                                      customPrompt = '', // 커스텀 프롬프트
                                    }) {
  const defaultPrompt = `도서 표지 일러스트를 생성해줘.
        장르: ${category}
        제목: ${title}
        줄거리 및 내용: ${content}
        위 장르의 분위기와 제목, 줄거리가 잘 드러나는 세련되고 감성적인 한국 출판사 북커버 스타일로 그려줘.`;

  // 커스텀 프롬프트가 있으면 우선 사용, 비어있으면 기본 프롬프트 사용
  const prompt = (customPrompt || '').trim() || defaultPrompt;

  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: 'gpt-image-2',
      prompt,
      n: count,
      size, // '672x1008' | '1024x1536'
      quality, // 'low' | 'medium' | 'high'
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.error?.message || 'OpenAI 이미지 생성 요청에 실패했습니다.');
    return null;
  }

  // 여러 장 요청(count > 1)인 경우 Data URL 배열로 반환
  if (count > 1) {
    return data.data.map((img) => `data:image/png;base64,${img.b64_json}`);
  }

  // 1장 요청 시 단일 Data URL 반환
  const b64 = data.data?.[0]?.b64_json;
  if (!b64) {
    alert('응답 데이터에 b64_json이 없습니다.');
    return null;
  }

  return `data:image/png;base64,${b64}`;
}

export default generateCoverDataUrl;
