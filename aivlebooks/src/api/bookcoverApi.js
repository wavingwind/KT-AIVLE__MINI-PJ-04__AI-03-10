async function generateCoverDataUrl({
                                        apiKey,
                                        title,
                                        author = '',
                                        content,
                                        category,
                                        quality = 'low',
                                        size = '672x1008',
                                        count = 1, // 생성 장수 (1~4장)
                                        customPrompt = '', // 커스텀 프롬프트
                                    }) {
    const trimmedCustom = (customPrompt || '').trim();

    // 커스텀 프롬프트가 있어도 전체 프롬프트에 제목, 장르, 줄거리를 필수로 포함
    const prompt = [
        `도서 표지 일러스트를 생성해줘.`,
        `[도서 기본 정보]`,
        `- 제목: "${title}"`,
        author ? `- 저자: ${author}` : null,
        `- 장르: ${category || '기타'}`,
        `- 줄거리 및 내용: ${content || ''}`,
        `[표지 스타일 및 지시사항]`,
        trimmedCustom
            ? `- 사용자 요청 연출: ${trimmedCustom}`
            : `- 위 장르의 분위기와 줄거리가 잘 드러나는 세련되고 감성적인 한국 출판사 북커버 스타일로 그려줘.`,
        `[필수 준수 규칙]`,
        `- 표지에 표시되는 도서 제목 텍스트는 반드시 "${title}"이어야 하며, 임의의 다른 제목으로 바꾸지 마.`,
    ]
        .filter(Boolean)
        .join('\n');

    try {
        const res = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey.trim()}`,
            },
            body: JSON.stringify({
                model: 'gpt-image-2.6-flare',
                prompt,
                n: count,
                size,
                quality,
            }),
        });

        const data = await res.json();

        if (!res.ok) {
            alert(data.error?.message || 'OpenAI 이미지 생성 요청에 실패했습니다.');
            return null;
        }

        if (count > 1) {
            return data.data.map((img) => `data:image/png;base64,${img.b64_json}`);
        }

        const b64 = data.data?.[0]?.b64_json;
        if (!b64) {
            alert('응답 데이터에 b64_json이 없습니다.');
            return null;
        }

        return `data:image/png;base64,${b64}`;
    } catch (err) {
        console.error('OpenAI 호출 에러 상세:', err);
        alert('이미지 생성 서버에 연결하지 못했습니다.\n(원인: OpenAI API Key 오타/잔액 부족, 광고 차단기 활성화, 또는 네트워크 차단)');
        return null;
    }
}

export default generateCoverDataUrl;
