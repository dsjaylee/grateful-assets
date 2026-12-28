# 감사벨 카페 에셋 저장소 (`grateful-assets`)

감사벨 카페 앱([`dsjaylee/grateful`](https://github.com/dsjaylee/grateful))에서 사용하는 **캐릭터 영상·스프라이트·포스터·배경·메뉴 이미지**와 메타데이터를 코드와 분리해 관리하는 저장소입니다.

## 새 캐릭터(바리스타) 추가하는 방법 (코드 수정 0줄)

1. `baristas/yeeun/` 폴더를 복사해 새 ID 폴더를 만듭니다 (예: `baristas/minji/` — 영문 소문자·숫자·하이픈만 사용).
2. 폴더 안에 아래 파일을 넣습니다:
   - `meta.json` (`id`를 폴더명과 동일하게 수정, 이름·소개·대사·근무시간 입력)
   - `idle-full.webm` (투명 배경 대기 루프 영상, 1.5MB 이하)
   - `idle-full-poster.webp` (정지 대표 이미지, 200KB 이하)
   - *(선택)* `idle-full-sprite.webp` (WebM 폴백 스프라이트, 1.5MB 이하)
   - *(선택)* `greet.webm` 등 터치/주문/감사 반응 영상 → `meta.json`의 `media.reactions`에 파일명 등록
3. 커밋 후 PR을 올리면 GitHub Actions가 **JSON 형식·필수 파일 존재·용량 상한**을 자동 검증합니다.

## 로컬 검증 및 매니페스트 생성

```bash
npm run validate   # 규격·파일·용량 검사
npm run build      # dist/manifest.json 생성
```

전체 규격과 앱 연동 설계는 [`grateful/docs/CHARACTER_ASSET_SPEC.md`](https://github.com/dsjaylee/grateful/blob/main/docs/CHARACTER_ASSET_SPEC.md)를 참고하세요.
