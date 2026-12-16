# DDS Decision Log

파운데이션·아키텍처 결정 기록 (CLAUDE.md 컨벤션, asklinq Decision Log 형식).
새 엔트리는 위에 추가.

---

## D-056 — Solid·TanStack 피어는 같은 메이저 안에서 열어 둔다 (2026-11-24)

**문제.** `dds-solid`·`dds-table`·`dds-table-solid`·`site-kit`이 `solid-js`를 정확히 `1.9.19`로, site-kit이 선택
피어 `@tanstack/solid-router`·`@tanstack/solid-start`를 정확한 버전으로 요구했다. 정확한 피어는 제품이 Solid나
TanStack의 보안 패치를 받으려면 DDS 릴리스를 기다리게 만든다. 실제로 devlab.kr이 벤더링한 site-kit tgz는
`solid-js 1.9.15`를 정확히 요구해 취약한 `seroval 1.5.6`이 lockfile에 남았다(Dependabot). 정확한 고정의 이유는 기록에
없었다.

**결정.** 피어는 같은 메이저 안의 캐럿 범위로 둔다: `solid-js ^1.9.19`, `@tanstack/solid-router ^1.170.30`,
`@tanstack/solid-start ^1.168.47`. 하한은 지금 검증한 버전이다. devDependencies와 릴리스 검증 스크립트가 설치하는
버전은 정확한 하한 그대로라, DDS는 계속 하한에서 빌드·테스트한다. 계약 테스트는 범위 문자열을 확인한다.

**트레이드오프.** 하한보다 새 패치·마이너와의 조합은 DDS CI가 직접 돌려 보지 않는다. Solid 1.x 안의 하이드레이션
호환과 TanStack 1.x 안의 API 호환에 기댄다.

**재검토 조건.** 상한 버전에서 하이드레이션 불일치나 어댑터 깨짐이 재현되면, 그 버전을 범위에서 빼거나
릴리스 검증에 상한 조합을 추가한다.

---

## D-055 — 세그먼트의 고른 면은 미끄러져 옮겨 간다 (2026-11-13)

**문제.** 세그먼트 컨트롤은 다른 칸을 고르면 이전 칸의 면이 사라지고 새 칸의 면이 나타났다(색만 100ms에
바뀜). 무엇이 어디로 옮겨 갔는지 보이지 않는다. 소유자 질문 "움직이면서 애니메이션 있는거지?"에 대한 답이
"색만 바뀐다"였고, 소유자가 미끄러지는 면을 골랐다("Yes, add sliding", 2026-11-13).

**결정.**

1. **고른 면은 칸마다 하나씩이 아니라 트랙에 하나다.** 다른 칸을 고르면 그 칸으로 미끄러져 가며, 가는 동안
   새 칸의 폭으로 늘거나 준다. `motion.duration.base`(200ms), `standard` 곡선 — 안드로이드 `DdsTabs` 밑줄과 같은
   움직임이다. 면의 모양은 D-054 그대로(`bg.raised`, 1dp `border.strong`, 그림자 1단계).
2. **옮겨 갈 때만 움직인다.** 처음 그릴 때, 같은 선택이 자리만 바뀔 때(회전, 글자 크기, 창 크기)는 움직이지 않고
   그 자리에 놓인다. 첫 프레임부터 고른 칸 위에 있다.
3. **움직임 줄이기를 따른다.** 웹은 `prefers-reduced-motion`에서 0ms, 안드로이드는 기기의 애니메이션 끄기에서 바로.
4. **웹은 잴 수 있을 때만 미끄러진다.** 트랙 안에 `.dds-segmented__indicator` 하나(`hidden`)를 두고, 브라우저에서
   붙는 작은 함수 하나(`attachSegmentIndicator`, dds-react·dds-solid·dds-vue에 같은 파일 — 테스트가 셋이 같은지 본다)가
   고른 칸의 상자(`--left/--top/--width/--height`)를 넣는다. 고른 칸이 바뀔 때만 위치 속성에 트랜지션을 걸고, 처음 놓을
   때와 크기가 바뀔 때는 걸지 않는다. **`ResizeObserver`가 없으면(서버, jsdom 테스트, 오래된 브라우저) 아무것도 하지
   않는다** — 표시는 숨은 채로, 고른 칸이 지금처럼 자기 면을 그린다. 미끄러짐만 없고 잃는 것은 없다. 재면 `:has()`로
   칸의 면을 비우고 표시가 면이 된다. 서버와 클라이언트 첫 렌더가 같은 숨은 `span`이라 하이드레이션도 그대로다.
   처음에는 Ark `SegmentGroup.Indicator`(Zag)를 썼다. Zag는 표시가 있으면 `ResizeObserver`를 조건 없이 쓰고
   (`win.ResizeObserver is not a constructor` — CI의 Solid 하이드레이트 검사가 잡았다), 시작할 때와 값이 바뀔 때만 재서
   나중에 붙이는 우회도 안 된다. 소비자의 jsdom 테스트에 폴리필을 요구하지 않으려고 직접 쟀다(소유자 지시: 테스트
   쪽 폴리필로만 덮지 말 것).
5. **안드로이드는 행 뒤의 손잡이(thumb) 하나.** 칸은 누름·hover·포커스만 그린다. 포커스 링은 손잡이의 선 위에 놓인다.

**대안.** ⓪ Ark `SegmentGroup.Indicator` — 위 4번. ① CSS 앵커 위치 지정(`anchor-name`) — 스크립트가 필요 없지만 Firefox가 아직 지원하지 않고, 앵커가
바뀔 때의 트랜지션이 브라우저마다 다르며, 한 페이지의 여러 컨트롤에 `anchor-scope`가 필요하다. ② 지금처럼 색만
— 소유자가 미끄러지는 쪽을 골랐다. ③ 300ms(`slow`) — 탭 밑줄과 다른 속도가 된다.

**다시 볼 때.** 앵커 위치 지정이 세 브라우저에서 트랜지션까지 같아지면 웹의 스크립트를 걷어 낼 수 있다.

---

## D-054 — 고른 세그먼트는 `bg.raised` 면에 그림자 1단계 (2026-11-13)

**문제.** 세그먼트 컨트롤의 고른 칸은 `bg.default` 면이었다. 밝은 화면에서는 흰 면이 `bg.subtle`
트랙 위로 올라와 보이지만, 어두운 화면에서는 `bg.default`(`zinc.950` `#09090B`)가 트랙
`bg.subtle`(`zinc.900` `#18181B`)보다 **어둡고** 그림자도 보이지 않아, 고른 칸이 구멍처럼 보였다.
Qooroo의 전체 화면 점검에서 실제로 지적됐다. 안드로이드 0.8.0과 웹 `SegmentedControl`이 같았다.
또 안드로이드 가이드 §10의 5번(카드·메뉴 그림자 없음)과 달리 이 면은 웹의 그림자를 그대로 두어
§10의 20번으로 소유자 확인을 기다리고 있었다.

**소유자 결정(2026-11-13, Qooroo 세션을 거쳐).** "아 그럼 그렇게 가자. 그림자는 너의 추천대로."
어두운 면의 색은 새 토큰으로 정했다(이 세션에서 고른 안).

**결정.**

1. **새 시맨틱 토큰 `color.bg.raised`.** 밝은 화면 `#ffffff`(전과 같은 흰 면), 어두운 화면
   `zinc.800`(`#27272A`) — `bg.subtle`보다 한 단계 밝다. 뜻은 "옅은 바탕 위로 올라온 면"이고 첫
   쓰임은 고른 세그먼트다. 제품이 정하는 바탕 셋(D-053)에는 넣지 않는다 — 시스템 값이다.
2. **고른 세그먼트 면은 `bg.raised`**, 웹(`dds-css` → react·solid·vue)과 안드로이드
   (`DdsSegmentedControl`)가 함께 바뀐다.
3. **그림자는 1단계 그대로.** 2단계는 2dp 트랙 간격 밖으로 번져 떠 있는 카드처럼 보인다. 1dp
   `border.strong` 선도 그대로다. 안드로이드 §10의 20번은 이것으로 확정이다.

**대비.** `text.primary`(`zinc.50`) 위 `bg.raised` 어두운 값 14.27:1, `text.secondary`
(`zinc.400`) 5.81:1. 밝은 화면은 전과 같다. `tests/foundation-contracts.test.mjs`와 안드로이드
`ColorSchemeTest`가 "두 테마 모두 `bg.raised`가 `bg.subtle`보다 밝고, 본문·보조 글자가 4.5:1 이상"을
고정한다.

**대안.** ① `border.default`(어두운 `zinc.800`)를 면에 칠한다 — 선 토큰을 면에 쓰는 것이고, 밝은
화면에서는 `zinc.200` 회색 면이 되어 웹 모양이 바뀐다. ② 트랙 위에 `overlay.hover-tint`(흰 8%)를
얹는다(약 `#2B2B2E`) — 덮개 토큰이라 hover한 다른 칸과 고른 칸이 똑같아진다. ③ `bg.elevated` —
어두운 값이 트랙과 같은 `zinc.900`이다.

**영향.** 웹 패키지는 토큰이 하나 늘었다(추가만, 이름 변경·삭제 없음). 어두운 화면의 세그먼트
컨트롤만 달라 보인다. 안드로이드는 0.8.1(`DdsColors.bgRaised` 추가). 이 토큰의 사본을 들고 있는
소비자(asklinq `apps/api/src/dds/tokens.ts`)는 다음 동기화 때 받는다.

**다시 볼 때.** `bg.raised`를 쓰는 두 번째 부품이 생길 때(토글 손잡이 등) — 뜻이 "고른 세그먼트"보다
넓어지는지.

---

## D-053 — 제품은 대비 예외를 적을 수 있고, 바탕 셋을 정한다 (2026-11-12)

**문제.** Qooroo가 앱 모양을 다시 정하면서 DDS 안드로이드 0.5.0으로 할 수 없는 것이 나왔다.
① 주황 `#FF6A1F` 바탕에 흰 글자(약 2.9:1) — `DdsTheme`이 4.5:1 미만 브랜드를 거부해 앱이 뜨지
않는다. ② 따뜻한 종이색 페이지 위의 흰 카드 — 제품이 바꿀 수 있는 것은 브랜드 여섯 색뿐이다.
"on-brand는 4.5:1"과 "브랜드 조각은 정확히 여섯 토큰"은 이 레포의 절대 불변 규칙이었다.

**소유자 지시(2026-11-12).** "dds규칙을 풀어서 예외 허용하게 해줘. 그리고 바탕도 자유롭게
바꿀수있게 해줘." 예외를 허용하는 방식은 "제품이 명시해야 허용".

**결정.**

1. **기본은 그대로다.** 글자 대비가 4.5:1에 못 미치는 브랜드는 `DdsBrand`가 거부한다.
2. **제품이 조합을 적으면 그 조합만 검사하지 않는다.** 하한은 없고 글자 크기·굵기 조건도
   없다. 밝은 화면과 어두운 화면에 따로 적는다. 조합은 셋이다.

   | 조합 | 검사하는 것 |
   | --- | --- |
   | `TextOnBrand` | 브랜드 면 위의 글자 |
   | `TextBrand` | 브랜드 색 글자 — 페이지·옅은 바탕·카드 바탕·옅은 브랜드 배경 위 |
   | `TextOnBackground` | 본문 글자와 보조 글자 — 페이지·옅은 바탕·카드 바탕 위 |

   적는 곳은 색을 정하는 곳과 같다. 리소스(`dds_allow_contrast_text_on_brand` 등 `bool` 셋,
   기본 `false`)나 코드(`DdsBrandColors(allow = setOf(DdsContrastPair.TextOnBrand))`).
   거부할 때의 오류 문구가 무엇을 어디에 적으면 되는지 알려 준다.
3. **제품이 정하는 색에 바탕 셋을 더한다.** 페이지 바탕(`bg.default`), 옅은 바탕(`bg.subtle`),
   카드 바탕(`bg.elevated`). 브랜드 여섯 색과 같은 방식으로 같은 이름의 리소스를 다시 정한다.
   정하지 않으면 DDS 값이다. 바탕을 바꾸면 그 위의 글자를 검사한다(2의 표).
4. **그 밖의 중립색은 계속 시스템 것이다.** 글자색, 선, 상태색, 덮개색.

**대안.** ① 4.5:1을 3:1로 낮춘다 — Qooroo의 2.9:1은 여전히 막히고, 모든 제품의 기본이 낮아진다.
② 검사를 끄는 스위치 하나 — 한 조합 때문에 켠 제품이 나머지 조합의 실수도 놓친다. ③ 큰 글자·굵은
글자에만 예외 — 주 버튼의 글자는 16sp SemiBold라 "큰 글자" 기준에 들지 않는다. ④ 검사를 경고로
바꾼다 — 경고는 읽히지 않는다. 0.5.0까지 이 검사가 잡은 것은 모두 앱이 뜨지 않아서 잡혔다.

**영향.** 버전만 올려도 달라지는 것이 넷 있다. 보조 버튼이 카드 바탕으로 채워진다(기본 밝은 화면에서는
전과 같고, 어두운 화면에서는 페이지보다 밝다). 메뉴의 그림자가 없어진다. 메뉴 안의 내용이 DDS의 세로 묶음
안에 놓인다. 브랜드 글자를 옅은 바탕과 카드 바탕 위에서도 검사해서, 0.5.0을 아슬아슬하게 통과한 브랜드는
거부될 수 있다. 0.5.0에서 `dds_color_bg_*`를 이미 덮어쓴 앱은 Compose의 바탕도 그 색이 된다. 자세한 것은
안드로이드 변경 기록 0.6.0의 "버전만 올려도 달라지는 것"과 "새로 거부될 수 있는 것". 규칙 문서의
"정확히 여섯 토큰"은 "여섯 토큰과 바탕 셋"이 되고, on-brand와 접근성 최소선에 "제품이 조합을
명시한 예외는 허용한다"가 붙는다. 웹 코드는 바꾸지 않는다 — 웹은 CSS 변수를 덮어쓰는 방식이라
막는 장치가 없었고, 규칙 문서만 고친다. `textBrand`는 이제 옅은 바탕과 카드 바탕 위에서도
검사한다(0.5.0은 페이지와 옅은 브랜드 배경만).

**트레이드오프.** 예외를 적은 조합은 DDS가 읽기 쉬움을 보증하지 않는다. 그 책임은 적은 제품에
있다. 컨트롤 테두리의 3:1(D-050)은 DDS 기본 바탕에서 맞춘 값이고 검사하지 않으므로, 바탕을
많이 바꾼 제품은 스스로 확인한다. 예외(`bool`)는 리소스 폴더의 규칙을 따른다 — `res/values`에만 적으면
어두운 화면에도 적용되고, 어두운 화면에서 다시 검사하게 하려면 `res/values-night`에 `false`를
적는다. 바탕 색은 다르다. DDS에 어두운 화면 값이 따로 있어서, `res/values`에만 적은 바탕은 밝은 화면만
바꾼다. 어두운 화면의 바탕은 `res/values-night`에 따로 적는다.

**검증.** 안드로이드 0.6.0. 단위 테스트 79개(브랜드 31개), 실패 없음. 기기 테스트 전체는 결과 파일을
읽었다 — 에뮬레이터(Android 16, 1080x2400): 74개 실행, 실패 없음, 건너뜀 없음. 실물 폰(SM-F971N, Android 17, 창
2448x1848): 74개 실행, 실패 없음, 2개 건너뜀. 폰에서 건너뛴 둘은 메뉴의 색 값 자체를 보는 검사다(폰의 화면 캡처가 눈 보호
필터로 물들어 있다). 리소스로 적은 예외와 바탕은 테스트 앱 리소스로 읽어 확인했다(`BrandResourcesTest`
6개). 카탈로그의 "Product colors"(주황 면 + 흰 글자, 종이색 페이지, 흰 카드, 버튼 넷, 끝 맞춤 메뉴)를
에뮬레이터에서 밝은·어두운 화면, 보통·가장 큰 글자 크기로 캡처해 보았다. DDS 기본 브랜드는 예외 없이
전부 통과한다(가장 좁은 조합 5.04:1). 구현하며 더한 규칙 둘: 제품이 정한 바탕은 불투명해야 하고(예외로도
통과하지 못한다), 어두운 화면에서 본문·보조 글자가 걸리면 오류 문구가 `res/values-night`에 정할 바탕의
이름을, 브랜드 글자가 걸리면 바꿀 색의 이름을 알려 준다. 리소스로 정한 것은 라이브러리의 테스트 앱 안에서
가짜 언어 폴더를 대역으로 써서 확인했다. 이 대역은 DDS가 `values-night`에 정한 색(바탕 셋 등)에서는 실제
앱과 다르게 동작한다 — 실제 앱에서는 `res/values`가 어두운 화면에 닿지 않는다. **확인하지 못한 것:** 오른쪽에서 왼쪽으로 쓰는 기기 언어, 폰의 다른 창 크기(1248x1972)에서 지금 코드의 전체 테스트, 제품
페이지에서 상단 줄과 아래 탭 말고 다른 부품의 픽셀, 제품 바탕 위의 컨트롤 테두리 3:1, 별도 앱(APK)에서의
리소스 덮어쓰기(라이브러리의 테스트 앱으로만 했다), TalkBack으로 듣기. 0.5.0을 아슬아슬하게 통과한 브랜드는
새로 거부될 수 있다(밝은 화면 `textBrand` 4.50~약 4.69:1, 어두운 화면 4.50~약 5.05:1 — 변경 기록).

**재검토 시점.** 예외를 적은 제품에서 읽기 어렵다는 보고가 나오면(하한을 둘지). 웹 제품이 같은
검사를 필요로 하면. 제품이 글자색이나 선 색까지 바꾸려 하면.

**English.** By owner decision, the two absolute rules "text on brand is 4.5:1" and "the brand
slice is exactly six tokens" are relaxed. The 4.5:1 check stays the default; a product may declare
an exception pair by pair (`TextOnBrand`, `TextBrand`, `TextOnBackground`), per theme, with no
floor, in resources or in code, and the rejection message says how. A product may also set the
page, subtle and card backgrounds; text on a changed background is checked. Other neutrals stay
the system's. Web code is unchanged (it never enforced the check); only the rule documents change.
An app that only moves up still changes: the secondary button is filled (lighter than the page in
dark), the menu loses its shadow, and brand text is newly checked on the subtle and card backgrounds
(Android changelog, 0.6.0).

---

## D-052 — 화면 틀: 창 폭이 메뉴를 정하고, 본문은 한 기둥에 선다 (2026-11-12)

**상태.** 배포했다(안드로이드 0.7.0, #147, `android-v0.7.0`, 2026-11-13). 정산나우가 로컬 빌드로 옮겨 배포 전에 확인했다. 앱의 모든 화면을 DDS 부품으로 옮기고, 475×751·704×933·933×704에서 밝은·어두운 화면으로(475×751은 글자 200%도) `DdsFrameCheck`와 `assertSameLines`로 쟀다 — 1dp 넘게 어긋난 시작선이 없었다. 펼친 폰의 전체 연결 테스트에서 DDS 탓의 실패는 없었다. 거기서도 확인하지 못한 것: 폰을 실제로 가로로 돌린 것, TalkBack, 접힌 폰의 전체 테스트. 설계 문서: `docs/superpowers/specs/2026-11-12-dds-android-screen-frame-design.ko.md`(설계와 달라진 것은 그 문서의 "달라진 것").

**문제.** 정산나우에서 소유자가 펼친 폰으로 찾았다. 화면마다 본문 시작선이 달랐고(펼친 가로에서 187,
147, 127, 끝에서 끝까지), 왼쪽 레일은 탭 화면에만 있었으며, 상단 줄은 화면 왼쪽 끝에서 본문은 가운데에서
시작했다. 원인은 하나였다. DDS에 숫자(여백 16/24, 기준 600)는 있는데 그 숫자를 지키게 하는 부품이 없어서
화면마다 폭을 손으로 적었다.

**결정.** 소유자가 2026-11-12에 정했다.

- **옆 여백은 16(창 폭 600 미만) / 24(600 이상)** 이다. 가이드 §10의 2번에 제안값으로 남아 있던 것을
  확정한다. 정산나우의 20은 이 값으로 옮긴다. 여백은 화면에 남은 영역이 아니라 창 폭으로 정한다.
- **숫자 넷을 더한다:** 고정 목록 시작 840, 본문 기둥 최대 680(여백 포함), 고정 목록 폭 264, 가운데 묶음
  최대 400. 정산나우가 실물 폰에서 검증한 값이다.
- **DDS 틀 부품이 메뉴를 그린다.** `DdsAppFrame`을 화면 전환기 바깥에 두고, 창 폭에 따라 레일(600 이상)과
  고정 목록(840 이상)을 그린다. 하단 탭은 최상위 화면이 전환기 안에서 그린다. 상세 화면이 탭 줄까지 덮어야
  하기 때문이다. 화면은 폭을 재지 않고 틀이 알려 주는 값만 읽는다.
- **중간 폭(600~839)은 레일만** 둔다. 목록은 한 화면으로 열고 뒤로 돌아온다.
- **본문은 한 기둥에 서고 상단 줄은 그 선에 맞춘다.** 뒤로 화살표와 마지막 아이콘은 눌리는 영역이 아니라
  보이는 그림이 본문 선에 서고, 제목은 로고 뒤든 화살표 뒤든 같은 자리에서 시작한다. 두 줄 제목은 창
  단위로 정해 모든 상단 줄의 높이가 같다.
- **검사 도우미를 새 꾸러미(`dds-compose-testing`)로 낸다.** 앱이 자기 화면들의 시작선과 메뉴를 잰다.

**대안.** ① Material의 적응형 틀을 감싼다 — 새 의존성, 목록 폭과 칸 전환을 그쪽 규칙으로 정함, 시작선
문제는 풀어 주지 않음. ② 숫자와 도우미만 준다 — 원인이 그대로 남는다. ③ 하단 탭도 틀이 그린다 — 상세
화면을 열 때 탭 줄이 전환과 따로 사라져 내용이 튄다.

**영향.** 기존 코드는 그대로 컴파일된다. `DdsTopBar`는 넓은 창에서 내용이 본문 기둥 폭에 모이고 600
이상에서 옆 여백이 24가 된다. 레일·하단 탭 라벨은 두 줄까지 쓴다. Maven 꾸러미가 셋이 된다. 정산나우는
틀·본문·상단 줄·측정 테스트를 DDS 것으로 바꾸고 여백이 20에서 16/24가 된다. Qooroo는 창 폭 분류·여백·본문
기둥만 골라 쓴다.

**구현하며 더 정한 것.** 가운데 묶음은 시스템 줄과 키보드를 피하고(입력칸이 키보드 위에 남는다), 조각 사이를
24 띄우고, 화면과 함께 밀려 들어오며, 자리 전체에 페이지 바탕을 칠한다(D-051 — 모든 화면은 아래 화면을 덮는다.
`NavDisplay`는 화면 뒤에 아무것도 칠하지 않는다). 고정 목록의 고르지 않은 줄은 레일과 같은 회색이다. 200%
글자에서 세 줄이 필요한 레일 라벨은 두 번째 줄 뒤에서 자르고 레일은 80 그대로다. 옆쪽 카메라 구멍이 있으면
레일이 차지하는 폭은 구멍 + 80이다. 검사 꾸러미는 Espresso 3.7.0을 함께 가져온다(Compose BOM의 3.5.0은
Android 17에서 돌지 않는다). 검사는 가운데 묶음 하나를 화면의 본문 하나로 센다.

**검증.** 단위 테스트·린트·빌드 통과. 기기 테스트 전체를 결과 파일로 읽었다 — 실물 폰(SM-F971N, Android 17,
접은 화면 1248x1972)에서 170개 실행, 실패 0, 오류 0, 건너뜀 2, 펼친 화면(2448x1848)에서 최종 코드로 174개 실행,
실패 0, 오류 0, 건너뜀 2(폰에서 돌 수 없는 메뉴의 색 값 검사 둘, 0.6.0과 같다).
틀 테스트는 테스트 안에서 창을 475×751, 704×933, 933×704로 고정한다. 견본 앱 하나(탭 둘, 들어간 화면, 목록이
있는 영역, 메뉴를 끈 화면, 로그인 묶음)를 세 창에서 `DdsFrameCheck`로 쟀고, 제품 페이지 색에서도 쟀다. 시계를
멈추고 프레임마다 본 것: 화면이 바뀌는 동안 레일의 자리와 픽셀이 그대로다. 탭 화면 위로 연 화면이 빈 프레임
없이 하단 탭을 덮는다. 가운데 묶음 화면이 모든 프레임에서 아래 화면을 페이지 바탕으로 덮는다. 새 테스트는
모두 실패하는 것을 먼저 보았다. 예외: 견본 앱 테스트의 페이지 색 검사와 `assertSameLines` 호출은 실패하는 것을
본 적이 없다. 카탈로그를 새 틀로 옮기고 Layout 쪽을 더해, 고정한 에뮬레이터에서 세 창(밝은
화면), 933×704 어두운 화면, 475×751 가장 큰 글자와 키보드를 캡처하고 본문의 선을 그어 보았다.

**확인하지 못한 것.** 정산나우가 자기 폰에서 확인(배포 조건). 폰에서 카탈로그. 틀과 함께 하는 뒤로 밀기. 진짜
옆쪽 카메라 구멍(테스트 안에서만 설정)과 `DdsFrameCheck`의 옆 여백 처리. 오른쪽에서 왼쪽으로 쓰는 기기 언어.
틀 밖의 화면 분할. 따로 만든 앱에서 테스트 꾸러미 받기, 릴리스 워크플로가 세 번째 꾸러미를 올리는지. TalkBack.

**재검토 시점.** 목록과 상세를 반반으로 나누는 앱이 둘 이상이 되면(지금은 Qooroo 하나). 반쯤 접은 자세를
써야 하는 화면이 생기면. 실물 폰 확인에서 선이 어긋나면.

**English.** Built, not released (Android 0.7.0). The window's width decides the menus (bottom tabs under
600dp drawn by the top-level screens, a rail from 600 and a pinned list from 840 drawn by `DdsAppFrame`
outside the screen switcher); the gutter is 16 / 24 by the window's width; one body column of at most 680dp
per screen; the top bar stands on the body's lines; a centered block of at most 400dp for a screen with one
thing to do; `kr.devslab:dds-compose-testing` lets an app check its own screens. Verified: the whole device
suite on the phone (SM-F971N, Android 17, folded 1248x1972: 170 run; unfolded 2448x1848 at the final code: 174 run), 0 failed, 2 skipped (the menu's
exact-color checks); the catalog looked at on an emulator forced to the three windows. Not verified:
JeongsanNow on its phone (the condition for the release), the back swipe, a real side cutout, a
right-to-left device language, split screen, the testing artifact from a separate build, TalkBack.

---

## D-051 — 화면은 겹쳐서 바꾼다: 바뀌는 동안 언제나 두 화면이 있다 (2026-11-11)

**문제.** 안드로이드 0.3.0과 0.4.0은 화면 전환의 페이드를 차례로 뺐다. 하단 탭의 150ms 페이드는
0.3.0에서, 앞으로·뒤로의 100ms 페이드는 0.4.0에서. 둘 다 실물 폰에서 깜빡임과 빈 프레임으로
보였기 때문이다(가이드 §2.3 규칙 20). 그 결과 탭 전환은 아무 움직임 없이 바뀌고, 앞으로·뒤로는
밀기만 남았다. 소유자 지적: 움직임을 계속 빼면 앱이 단순하고 재미없어진다.

**원인.** 세 문제는 하나였다. 새 화면이 나타나기 시작할 때 이전 화면이 이미 없었다. 페이드
자체가 아니라 "아무것도 없는 자리 위로" 나타난 것이 문제였다.

**결정.** 화면이 바뀌는 동안에는 언제나 두 화면을 겹쳐 둔다. 앞으로·탭: 이전 화면을 불투명하게
그대로 두고 새 화면 전체를 그 위에 서서히 나타낸다(`Fast` 100ms, 탭 `Short` 150ms, 선형). 뒤로:
떠나는 화면을 돌아갈 화면 위에서 서서히 지운다(100ms) — 호스트가 돌아갈 화면을 떠나는 화면 아래에
놓기 때문이다. 내용의 밀기(24dp, 300/200ms)는 그대로 `DdsScreenMotion`·`ddsScreenContent`가 맡는다.

이 값을 `ddsScreenChange(move, reduced)`로 제공한다. Compose의 `ContentTransform`을 돌려주므로
Navigation 3 `NavDisplay`의 전환 설정 세 곳에 그대로 들어간다 — 정산나우와 Qooroo가 쓰는 호스트다.
화면을 직접 바꾸는 앱을 위해 같은 값을 쓰는 `DdsScreenHost(screen, move)`도 둔다(카탈로그가 쓴다).
각 화면을 `background` 위에 그리고, 떠나는 화면은 누를 수 없고 화면 낭독기에 보이지 않으며
`LocalDdsScreenActive`가 false다. 이전 화면을 남기는 데는 `AnimatedContent`의
`ExitTransition.KeepUntilTransitionsFinished`를 쓴다.

같은 작업에서 고친 것: Navigation 3에서 뒤로 돌아간 화면이 밀리지 않던 문제. `DdsScreenMotion`이
"도착함"을 저장 상태에 기억하는데, Navigation 3은 뒤로 돌아간 화면에 그 저장 상태를 돌려준다.
저장 상태가 돌아오는 두 경우를 창으로 가른다. 이미 화면을 보여 준 적이 있는 창이면 사람이 돌아온
것(도착), 다시 만들어진 창이 처음 보여 주는 화면이면 창만 바뀐 것(도착 아님). `DdsScreenHost`에서는
떠나는 화면이 터치를 받지 않는다 — 뒤로 갈 때는 사라지는 동안 위에 있으므로 따로 막는다.

함께: 고르거나 누르거나 초점이 가서 바뀌는 색(칩, 버튼의 누름 색, 입력칸 테두리, 탭 라벨)은
`Fast` 100ms에 걸쳐 바뀐다 — 웹의 `motion.duration.fast`와 같은 값(웹은 칩·버튼·탭만 서서히 바꾼다). 탭 밑줄은 고른 탭으로
`Base` 200ms에 미끄러진다.

**대안.** ① 페이드 없이 둔다 — 0.4.0. 소유자가 거부. ② `DdsScreenMotion`의 페이드 값을 되돌린다 —
호스트가 이전 화면을 남기지 않는 한 같은 빈 프레임이 돌아온다. ③ 이전 화면을 흐리게 내보내며
교차시킨다 — 중간에 두 화면의 합이 불투명하지 않아 뒤의 창 배경이 비친다(어두운 화면에서 밝아짐).
이전 화면을 불투명하게 두고 새 화면만 나타내면 어느 프레임에서도 뒤가 비치지 않는다.

**영향.** 버전만 올리면 적용되는 것: 뒤로 가기 밀기, 색 전환, 탭 밑줄. 앱에서 세 줄을 바꿔야
적용되는 것: 페이드 — `NavDisplay`의 `transitionSpec`·`popTransitionSpec`·`predictivePopTransitionSpec`에서
`EnterTransition.None togetherWith ExitTransition.None`을 `ddsScreenChange(…)`로. 이전 화면을 언제
치울지는 호스트가 정하고 그 설정은 앱 코드에 있어서, 화면 안에 들어가는 `DdsScreenMotion`으로는 대신할
수 없다. 모든 화면이 자기 아래를 가려야 한다는 조건이 생긴다: 화면마다 배경을 두고, 떠나는 화면을
비우지 않는다(정산나우는 일부 화면을 떠나는 즉시 비운다 — 그 이동은 `DdsMove.None`으로). 옛 규칙
18(지금의 19) "제목은 흐려지지 않는다"는 "두 화면의 제목이 다르면 새 제목으로 서서히 바뀐다"로 바뀐다. 이전 화면이
100~150ms 더 컴포지션에 남는다.

**검증.** 기기 테스트, 시계를 멈추고 프레임 단위로. `NavDisplayOnDeviceTest`(5개): 실제 Navigation 3
1.1.2 `NavDisplay` 안에서 앞으로·뒤로·탭 전환의 모든 프레임이 두 화면의 색뿐이고 바탕이 보이지 않음,
앞으로·뒤로의 밀기 — 뒤로 가기 밀기 테스트는 고치기 전 코드에서 실패하는 것을 먼저 확인했다.
`MotionOnDeviceTest`(9개): `DdsScreenHost`에서 같은 것과, 떠나는 화면이 전달받고 덮인 뒤 빠짐, 뒤로
갈 때 위에 있는 떠나는 화면이 눌리지 않음, 중간에 되돌린 전환에서도 비는 프레임이 없음, 밀려 들어오는
내용이 옆 메뉴 위로 그려지지 않음, 첫 화면은 들어오지 않음, 칩 색이 50ms에 중간값.
`RebuiltWindowTest`(2개): 액티비티를 실제로 다시 만들었을 때 다시 들어오지 않고, 그 뒤에 돌아간 화면은
들어옴. 눌림·재생성·옆 메뉴 테스트는 고치기 전 코드에서 실패하는 것을 먼저 확인했다. 기기에서
애니메이션을 꺼 두면 이 테스트들은 건너뛴다(통과로 세지 않는다). `MotionTest`에 값. 카탈로그를
10배 느리게 해 중간 프레임 캡처. **실물 폰 프레임 단위 측정(2026-11-12, 정산나우).** SM-F971N 접힌
화면, 어두운 화면, 60fps 프레임 비교: 탭 5번·열기 2번·뒤로 2번에서 바뀌는 도중 앞뒤 화면보다 비는
프레임이 없었고, 탭은 약 150ms에 걸쳐 바뀌었으며, 뒤로 갈 때 내용이 앞쪽에서 밀려 들어왔다. 재지 못한
것: 뒤로 쓸어 넘기기(버튼 3개 방식 폰), 접고 펴기·돌리기의 프레임, 펼친 화면, 밝은 화면.

**트레이드오프.** 뒤로 갈 때의 겹침 순서는 Navigation 3이 화면을 쌓는 방식에 맞춘 것이다. 다른
호스트가 돌아갈 화면을 위에 놓는다면 뒤로 가기 값이 맞지 않는다. 테스트는 1.1.2에 고정돼 있다.

**재검토 시점.** 펼친 화면이나 뒤로 쓸어 넘기기의 실물 폰 녹화에서 빈 프레임이나 겹침이 보이면. Navigation 3이 화면을 쌓는 방식을
바꾸면(버전을 올릴 때 `NavDisplayOnDeviceTest`가 잡는다).

---

## D-050 — 입력 컨트롤의 테두리는 바탕과 3:1: `border.control`과 중간 회색 (2026-11-11)

**문제.** 빈 입력칸, 체크 안 된 상자, 선택 안 된 라디오는 테두리만으로 어디 있는지 알아본다.
그 테두리가 `border.strong`(`zinc.300` / `zinc.700`)이었고, 바탕과의 대비는 밝은 화면에서
약 1.5:1, 어두운 화면에서 1.7~1.9:1이었다(WCAG 1.4.11은 3:1). 어두운 화면의 안내 글귀
(`text.muted` = `zinc.500`)도 4.1:1(카드 위 3.7:1)로 4.5:1에 못 미쳤다. 안드로이드 접근성
점검에서 드러났고 웹도 같은 값이었다.

**결정.** ① 회색 팔레트에 중간 단계 둘을 더한다 — `zinc.450` `#8e8e97`, `zinc.550`
`#696972`. ② 시맨틱 토큰 `color.border.control`을 새로 두고 밝은 화면은 `zinc.450`,
어두운 화면은 `zinc.550`에 대응시킨다. ③ 글을 넣거나 체크하는 컨트롤(입력칸, 텍스트 영역,
선택, 숫자 입력, 날짜 선택, 체크박스·라디오, 선택 카드, 세그먼트 컨트롤의 틀)의 평상시
테두리를 `border.strong`에서 `border.control`로 옮긴다. ④ 어두운 화면의 `text.muted`를
`zinc.450`으로 올린다. `border.strong`과 `border.default`의 값은 바꾸지 않는다.

| | 밝은 화면 | 어두운 화면(바탕 / 카드) |
| --- | --- | --- |
| `border.strong` (그대로) | 1.48:1 | 1.91 / 1.70 |
| `border.control` (새로) | 3.25:1 | 3.66 / 3.26 |
| `text.muted` | 4.83:1 (그대로) | 4.12 / 3.67 → 6.13 / 5.46 |

**근거.** 소유자 판단: 쓰는 사람이 나이 들어 간다. 대비 감도는 40대 중반부터 떨어지고,
글자를 키워도 옅은 선은 보이지 않는다. 그래서 고대비 모드가 아니라 기본값으로 한다 —
설정을 찾아 켜는 사람은 드물고, 정작 필요한 사람은 "화면이 흐리다"고만 느낀다.
① 있는 단계로 맞추는 안 — `zinc.400`은 2.56:1로 못 미치고 `zinc.500`은 4.83:1로 안내
글귀와 같은 진하기가 되어 테두리가 과하게 무거워진다. 그래서 중간 단계를 만든다.
② `border.strong` 값을 바꾸는 안 — 구분선과 버튼 외곽선까지 진해지고, 앱이 그 토큰을
직접 쓴 곳이 예고 없이 바뀐다. 새 토큰이면 무엇이 바뀌는지가 분명하다.
③ 아래쪽 한 줄만 진하게 하는 안(Material, Carbon) — 기준은 맞지만 네 변이 같은 상자라는
DDS의 모양이 바뀐다.

**범위에서 뺀 것.** 라벨이 있는 버튼(secondary, 아이콘 버튼), 칩의 외곽선, 카드 테두리,
구분선, 빈 상태의 점선 — 글자나 모양으로 알아볼 수 있어 3:1 대상이 아니다. 입력칸 옆의
secondary 버튼은 테두리가 더 옅게 보인다.

**영향.** 이미 배포된 버전은 변하지 않는다. `dds-css`만 올리고 `dds-tokens`를 올리지 않은
제품(토큰 사본을 든 제품 포함)에서는 새 변수가 없으므로 CSS가 `border.strong`으로
떨어진다 — 테두리가 사라지지 않고 예전 진하기로 남는다. 새 버전으로 올린 제품에서 DDS 부품의 컨트롤
테두리가 진해지고 어두운 화면의 안내 글귀가 밝아진다. 앱이 입력칸을 직접 그린 화면은
`border.control`로 바꿔 줘야 한다. `@devslab/dds-tokens`·`dds-css`(웹), 안드로이드 0.5.0
(`borderControl`, Material `outline` 역할), `preview/index.html`, 명세 표.

**검증.** `tests/foundation-contracts.test.mjs`가 두 테마에서 `border.control`이 바탕·섹션·
카드 위 3:1 이상, `text.muted`가 4.5:1 이상임을 고정하고, 폼 컨트롤 CSS가 테두리를
`border.control`로 그리고 `border.strong`은 그 폴백으로만 쓰는지 본다. 같은 테스트가 `border.strong`이 3:1에 못 미친다는 것도 확인한다(이 토큰이
필요한 이유). 안드로이드 `ColorSchemeTest`도 같다. 에뮬레이터에서 밝은·어두운 화면 캡처.

**트레이드오프.** 팔레트에 Tailwind 계열에 없는 단계(450, 550)가 생긴다. 입력칸과 버튼의
테두리 진하기가 달라진다. 옅은 선으로 만든 조용한 인상이 컨트롤에서는 줄어든다.

**재검토 시점.** 버튼 외곽선도 진하게 해 달라는 요구가 나오거나, 채운 버튼 위의 포커스
링(면에 묻힘)을 다룰 때. 유럽·공공 시장에 들어갈 때 — 그때는 남은 3:1 항목을 전부 본다.

---

## D-049 — 어두운 화면의 위험·정보 글자색을 한 단계 밝힌다 (2026-11-11)

**문제.** 상태 메시지는 "옅은 상태색 배경 + 같은 계열 글자" 쌍으로 그린다. 어두운
화면의 네 쌍은 모두 400 글자 / 900 배경이었는데, 빨강과 파랑은 같은 단계라도
초록·노랑보다 어두워서 두 쌍만 스펙 §6의 글자 대비 4.5:1에 못 미쳤다 — 위험
`red.400` on `red.900` 3.62:1, 정보 `blue.400` on `blue.900` 4.07:1. 오류 문구가
어두운 화면에서 가장 읽기 어려운 글자였다. 안드로이드 대비 테스트를 쓰다가 찾았고
(D-048), 웹도 같은 토큰이라 같은 미달이었다.

**결정.** `tokens/semantic.dark.json`의 두 줄만 바꾼다. 팔레트 값은 그대로다.

| 토큰 (dark) | 전 | 후 | 자기 배경 위 | 화면 바탕(`zinc.950`) 위 |
| --- | --- | --- | --- | --- |
| `color.status.danger` | `red.400` `#f87171` | `red.300` `#fca5a5` | 3.62 → 5.28 | 7.19 → 10.48 |
| `color.status.info` | `blue.400` `#60a5fa` | `blue.300` `#93c5fd` | 4.07 → 5.74 | 7.83 → 11.03 |

성공(`green.400`, 5.23)과 경고(`amber.400`, 5.43)는 이미 넘으므로 그대로 둔다. 밝은
화면은 바뀌지 않는다.

**근거.** ① 배경을 더 어둡게 하는 안 — 팔레트에 900보다 어두운 단계가 없어 새 값을
만들어야 한다. ② "상태 메시지는 3:1까지 허용"을 명세에 예외로 적는 안 — 가장 잘
읽혀야 하는 글자에 예외를 두게 된다. ③ 글자를 한 단계 밝히는 안(채택) — 있는 값만
쓰고 두 줄이며, 네 쌍이 한 기준을 지킨다.

**영향.** 어두운 화면에서 오류·안내의 글자와 아이콘, 입력칸 오류 테두리가 한 단계
밝아진다. 위험 버튼의 채움색도 같이 밝아지고 그 위 글자(`text.on-status` =
`zinc.950`)의 대비는 더 커진다. `@devslab/dds-tokens`(웹 전 제품), 안드로이드 생성물
(0.2.1), `preview/index.html`, 명세 표가 함께 바뀐다. 사본을 든 소비자(asklinq)는
재동기화한다.

**검증.** `tests/foundation-contracts.test.mjs`가 두 테마의 네 쌍을 4.5:1로 고정한다
(변경 전 값에서 실패하는 것을 확인). 안드로이드 `ColorSchemeTest`의 바닥을 3:1에서
4.5:1로 올렸다.

**트레이드오프.** 네 상태색의 어두운 화면 단계가 더는 같지 않다(성공·경고 400, 위험·
정보 300). 규칙은 "같은 단계"가 아니라 "자기 배경 위 4.5:1"이다.

**재검토 시점.** 상태색 배경(900)을 바꾸거나 상태색을 채움 면으로 넓게 쓰는 부품이
생길 때 — 그 쌍의 대비를 다시 잰다.

---

## D-048 — 안드로이드는 Kotlin·Compose 네이티브로, 값은 토큰에서 생성한다 (2026-11-10)

**문제.** 안드로이드 네이티브 앱 셋(정산나우, Qooroo, EDS 치과)이 DDS 값을
손으로 옮겨 적었다. 정산나우는 하늘색이 셋(`#0891B2`·`#0E7490`·`#06B6D4`)으로
갈리고, 어두운 화면 주 버튼이 `#67E8F9` 통면이 되고, 버튼 높이가 48·52로
섞였다. 스펙 §8과 백로그 10번은 모바일을 "RN 또는 Ionic"으로만 적어 두었는데,
실제 소비자는 Kotlin·Jetpack Compose·Material3였다.

**결정.**

1. **세 번째 길을 연다.** 안드로이드 네이티브는 Kotlin·Compose로 간다. 저장소
   최상위 `android/`에 Gradle 프로젝트를 두고 Maven Central에
   `kr.devslab:dds-android-tokens`(값만, Compose 의존 없음)와
   `kr.devslab:dds-compose`(테마·모션·부품·아이콘 — 첫 배포는 0.2.0)를 낸다. 최소 API 26.
   `packages/` 아래에 두지 않는 이유: pnpm 워크스페이스와 changesets가 npm
   패키지로 다루려 한다. 둘로 나눈 이유: 스플래시 테마는 Compose가 뜨기 전에
   XML에서 그려진다.
2. **값은 생성한다.** `scripts/generate-android-tokens.mjs`가 `tokens/*.json`에서
   Kotlin 상수와 XML 리소스를 만든다. 생성물은 커밋하고(Gradle 빌드가 Node 없이
   돌도록), `pnpm run check`가 다시 생성한 결과와 글자 단위로 비교한다. 참조
   해석기는 웹 빌드와 한 벌을 같이 쓴다(`packages/dds-tokens/resolve.mjs` — 웹
   산출물은 바이트까지 같음을 확인). `android/`의 생성물 밖에 hex나
   `Color(0x…)`가 있으면 `scripts/check-android-sources.mjs`가 막는다.
3. **네이티브 전용 값은 `tokens/native.json`.** 컨트롤 높이(40·48·56), 입력칸 56,
   터치 48, 목록 행 56·72, 바 64·80, 150ms, 순차 30ms × 6, 밀기 24, 로고 이동
   곡선, 큰 글자 모드의 글자 표. 웹 산출물은 이 파일을 읽지 않는다.
4. **Material3 `primary` = `text.brand`.** Material의 `primary`는 채움 면과
   글자색을 겸하고 DDS는 둘을 나눈다. `primary`에 글자용 색을 넣어 Material
   부품이 그대로 4.5:1을 넘게 하고, 채움 면은 `DdsTheme.colors.bgBrand`를 직접
   쓴다(밝은·어두운 화면에서 같은 색, 소유자 결정). `surfaceVariant`는
   `border.default`다 — 어두운 화면에서 `bg.subtle`과 `bg.elevated`가 같은
   색이라, 그대로 두면 Material이 카드 글자색을 보조색으로 고른다.
5. **글꼴은 Pretendard 하나.** Compose는 글꼴을 굵기로 고르므로 Geist와
   Pretendard를 한 묶음에 넣으면 첫 글꼴만 쓰인다. site-kit이 가진 가변 글꼴에서
   굵기별 정적 파일을 만들고 라틴 + KS X 1001 한글 2,350자로 줄였다(굵기당 약
   0.5MB). 그 밖의 음절은 시스템 글꼴로 대체된다.
6. **버전은 웹 트레인과 따로 간다(스펙 §7의 예외).** 웹은 0.32.x이고 거의 매일
   오르는데 대부분 안드로이드와 무관하다. 0.1.0에서 시작하고 `android-v*`
   태그로만 배포한다. 생성물에는 `@devslab/dds-tokens` 버전을 넣지 않고 토큰
   파일의 해시를 넣는다 — 버전을 넣으면 자동 릴리스 PR마다 어긋남 검사가
   실패한다. 버전은 빌드할 때 POM 설명에 적힌다.

7. **브랜드 색은 앱이 덮어쓴다 — 웹과 같은 여섯 토큰, 같은 이름.** 앱이
   `dds_color_bg_brand` 등 색 리소스를 자기 `res/values`에 다시 정하면 XML(스플래시·
   창 바탕)과 Compose(`DdsTheme`의 기본 브랜드가 그 리소스를 읽는다)가 한 곳에서 함께
   바뀐다. 밤 리소스에는 밝은 화면과 **다른 색만** 둔다 — 같은 색을 밤에도 적어 두면
   앱이 `values`에서 덮어써도 어두운 화면에서 라이브러리 값이 이긴다(빌드 결과로 확인하고
   고쳤다). 면 위 글자색은 on-brand 규칙이 정한다(`onBrandFor`, 기본값). 면 위 글자,
   화면 바탕 위 브랜드 글자, 옅은 브랜드 배경 위 브랜드 글자 중 하나라도 4.5:1에 못
   미치면 `DdsBrand`가 거부한다. 메인 색 하나에서 나머지 다섯을 유도하는 규칙은 웹에도
   없으므로 만들지 않았다.
8. **모션과 디테일이 이 시스템의 중심이다.** 정산나우(커밋 `8f56362`)와 Qooroo에서 실제로
   잡아낸 것을 가이드 §2에 규칙 + 재사용 코드 + 확인 방법으로 올렸다: 스플래시 그림
   규칙(기본 상태는 완성본, "값이 같은 구간"으로 시작 지연), 넘겨주기(도착 자리 등록에
   소유자 기록, 첫 프레임부터 재는 한도, 창 바탕의 로고), 내용만 미는 화면 전환, 겹쳐
   그리는 진행 표시줄, 정지 자리 표시, 작업이 끝날 때까지 표시하는 당겨서 새로고침.
9. **웹에 규칙이 없는 것은 임의로 확정하지 않는다.** 터치 화면의 컨트롤 높이, 150ms·
   순차 간격, 정지 자리 표시, 카드 그림자, 큰 글자 표, 아래 탭 선택 표시, Material3
   대응표 등 13가지를 가이드 §10에 "지금 넣어 둔 값"과 함께 모았다. 소유자가 DDS
   규칙으로 정한다.

**세 앱에서 고른 것.** 웹 DDS에 값이 있으면 DDS가 이긴다(둥글기 4/8/12/16,
어두운 바탕 zinc.950, 사라질 때 이징, 굵기 상한 700). DDS에 없는 값은 앱들에서
골랐다: 버튼 높이는 48 하나(혼용이 문제였다), 화면 전환은 정산나우의 "내용만
밀기"(화면 전체 fade는 깜빡임으로 읽힌다는 실측 교훈), 순차 등장 30ms × 6,
작업이 끝날 때까지 표시하는 당겨서 새로고침. 근거는
`docs/superpowers/specs/2026-11-10-dds-android-native-design.ko.md` §2.

**검증.** 생성기 테스트 8개(기대값은 생성기를 거치지 않고 JSON을 직접 따라가서
얻음, 알파 바이트 순서, 알 수 없는 `$type`은 실패, 어긋남, hex 검사). JVM 단위
테스트 36개(대응표와 토큰 값 일치, 브랜드 대비 거부 세 쌍, on-brand 규칙, 표면별
글자색, 순차 간격, 화면 진입, 스플래시 넘겨주기 상태·도착 자리 소유자·대기 조건).
독립 코드 리뷰의 지적 14건 중 12건을 반영했다(RTL에서 로고 출발 위치, 스크롤로
돌아온 항목의 재등장, 어두운 화면 스낵바 액션 대비, 이모지를 깨는 줄바꿈 도우미 등). `catalog` 앱을 전용 에뮬레이터에서 밝은·어두운·글자
배율 200%·큰 글자 모드·애니메이션 삭제로 띄워 캡처를 확인했다. 임시 소비자
프로젝트가 로컬 Maven에서 두 좌표를 받아 빌드됐다.

**찾은 결함(이번에 고치지 않음).** 어두운 화면의 상태색 두 쌍이 스펙 §6의
4.5:1에 못 미친다 — 위험(red.400 on red.900) 3.62:1, 정보(blue.400 on blue.900)
4.07:1. 웹도 같은 값이다. 토큰을 바꾸면 전 제품에 영향이 있으므로 따로 다룬다.
안드로이드 테스트는 지금 닿는 3:1을 바닥으로 고정해 두었다. → D-049에서 고쳤다.

**트레이드오프.** 생성물을 커밋하므로 토큰 변경 PR의 diff가 커진다. Compose
모듈은 Android 전용이라 Kotlin Multiplatform 앱(EDS 치과)은 값 모듈의 숫자만
옮겨 쓸 수 있다. 글꼴 네 파일이 AAR에 약 1.9MB를 더한다.

**재검토 시점.** 두 번째 네이티브 플랫폼(iOS, Compose Multiplatform)이 실제
소비자로 생길 때 — 값 모듈을 멀티플랫폼으로 옮기는 것을 먼저 본다. 웹과
안드로이드를 같은 날 같은 값으로 내야 하는 일이 반복될 때 — 버전을 묶는 것을
다시 본다.

**0.2.0 추가 (같은 날).** 첫 Maven Central 배포는 0.1.0이 아니라 0.2.0이다 — 부품(버튼, 입력칸, 선택 3종, 카드·목록 행, 안내·배지·칩, 빈 상태, 상단 바·아래 탭·레일,
다이얼로그)과 `dds-icons`에서 생성한 아이콘을 함께 낸다(소유자 결정: 부품 없이 내지
않는다). 부품의 값 중 웹에 근거가 있는 것은 웹을 따랐다: 비활성 불투명도 0.45
(`button.css`), 빈 상태의 점선 테두리(`emptystate.css`), 다이얼로그 둥글기 12. 웹에
없는 것은 가이드 §10에 14~16번으로 더했다. 스플래시는 실물 기기(Android 17) 여섯 번
측정에서 로고 없는 프레임이 0회였고, 아이콘 없는 스플래시에서는 로고를 날리지 않는다
(`splashShowedMark`).

---

## D-047 — 포커스 링은 자기 테두리에 붙인다: `focus.offset` = 0 (2026-11-10)

**문제.** `.dds-btn:focus-visible`이 2px 링을 `outline-offset: 2px`로 바깥에
그렸다. 테두리가 보이는 버튼(secondary 등)은 테두리 → 흰 틈 → 링이 되어
버튼 둘레에 **선이 두 개** 생긴다. 소유자가 만드는 사이트마다 이 이중선을
지적했다. #122가 입력 필드를 안쪽(-2px)으로 옮겼지만 버튼과 다른 작은
컨트롤은 바깥 틈을 그대로 두었다.

**결정.** 링 두께(`space.2`)와 색(`color.border.focus`)·강제 색상
(`Highlight`)은 그대로 두고 위치만 바꾼다. 자기 테두리나 면이 있는
컨트롤은 **테두리 바로 바깥에 붙인다**(offset 0) — 테두리와 링이 조금 두꺼운
한 줄로 합쳐진다. 값은 새 파운데이션 토큰 `focus.offset`(0,
`--dds-focus-offset`, tokens.ts `focus.offset`) 하나로 두고 컴포넌트는 숫자
대신 이 변수를 쓴다. 토큰이 없는 오래된 tokens.css와 짝이 되어도 변수가
무효가 되어 기본값 0이 되므로 결과는 같다.

- **붙임(0):** `.dds-btn`(4종×3크기), `.dds-iconbtn`, `.dds-chip`,
  `.dds-top-nav__trigger/__item`, `.dds-console-rail__item/__group-toggle`,
  달력 팝업 안 초점(`.dds-date-picker-content :focus-visible` — 맞닿은 칸과
  선택 칸의 면), site-kit `.site-locale-flag__trigger`와 `.site-footer__langs-trigger`.
  푸터의 언어 선택은 드롭다운을 여는 컨트롤이므로 일반 링크와 구분한다.
- **테두리도 초점색:** 면이 없는 테두리 컨트롤(버튼 secondary·ghost·변형 없음,
  아이콘 버튼 전 변형, 칩 — 선택 칩 포함)은 초점 동안 자기 1px 테두리도
  `color.border.focus`로 칠한다. 붙이기만 하면 연회색 테두리가 진한 링 안쪽에
  가는 선으로 남아 가까이서 두 톤으로 읽혔다. 이제 테두리+링이 한 색의 3px
  가장자리다. 면이 있는 primary·danger는 투명 테두리 밑으로 면이 보여 그대로
  둔다. 강제 색상 모드는 바꾸지 않았다(테두리·링 모두 시스템 색).
- **안쪽(-2px):** `.dds-input__clear` — 입력 테두리 3px 안쪽에 있어 바깥 링은
  어느 위치든 그 테두리 옆에 둘째 선을 만든다. 기존 안쪽 규칙(입력류 #122,
  탭·세그먼트·목록 행·표 행·크기 조절·데이터 그리드 셀·국기 메뉴 항목)은 그대로.
- **2px 틈 유지:** 체크박스·라디오(18px 상자에 붙이면 "더 굵은 상자"로 읽혀
  체크 상태와 같은 신호가 됨), 스위치(끔 상태 트랙 회색이 초점 회색과 가까워
  붙이면 트랙이 커진 것처럼 합쳐짐), `.dds-table__sort`(테두리·패딩 없는
  머리글 라벨 — 붙이면 글자에 닿고, 겹칠 가장자리가 없음), site-kit
  `.site-consent__link`·`.site-consent-trigger`
  (인라인 텍스트 링크).

**검증.** `tests/foundation-contracts.test.mjs`가 dds-css·site-kit·
dds-table-react/vue의 모든 초점 규칙을 읽어 양수 offset을 위 허용 목록 밖에서
금지한다(버튼을 2px로 되돌리면 실패하는 것 확인). 실제 렌더: 버튼 4종×3크기,
아이콘 버튼·칩·내비·레일·달력 칸·지우기 버튼, 툴바·`overflow:hidden` 카드·
다이얼로그 푸터·`overflow-x:auto` 표(마지막 행 포함) 안에서 라이트/다크 모두
한 줄이고 잘리지 않음. 붙이면 링 바깥 끝이 2px 안으로 들어오므로 기존보다
잘릴 여지는 줄어든다.

**트레이드오프.** 채운 버튼(primary·danger)에서는 링이 면에 바로 닿아
명도 대비가 낮다(라이트 링 #52606d 대 red.700 ≈ 1.0:1, cyan.500 ≈ 2.7:1).
초점 표시는 링이 덮는 바탕 대비로 판단한다 — 링 대 페이지 바탕은 라이트
6.5:1, 다크 10.2:1(카드 9.1:1)로 그대로다. 채운 버튼은 "회색 테두리가 생긴
버튼"으로 읽히고, 틈이 사라진 만큼 초점 시 시각적 외곽이 2px 줄어든다.

**재검토 시점.** 채운 버튼의 초점이 면과 섞여 보인다는 보고가 나오면(그때는
링 색이 아니라 면과 링 사이 1px 바탕색 띠 같은 방식을 먼저 검토), 또는
체크박스·스위치의 이중선도 같은 지적을 받으면.

---

## D-046 — 제품 로케일용 국기 6개(MY·LA·KH·MM·PH·MN)를 더 벤더링한다 (2026-11-10)

**결정.** flag-icons 7.5.0(MIT, 기존 14개와 같은 4x3 원본)에서 말레이시아·라오스·
캄보디아·미얀마·필리핀·몽골 국기를 `flags/`에 추가한다. 가족 `LOCALES`·
`FLAG_COUNTRY`는 **넓히지 않는다** — 제품 레지스트리가 `flagCountry: "my"` 식으로
지목해 쓴다(D-018). 생성기에 `PRODUCT_COUNTRIES` 목록을 두어 `VENDORED`와
`FLAGS_BY_COUNTRY`에만 들어가게 한다. 중국(`cn`)은 넣지 않는다.

**근거.** 동남아·몽골어를 하는 제품(Qooroo 등)이 국기를 자기 안에 복사하지 않게
하려는 D-018의 같은 이유다. 본문은 여전히 서버 빌드/지연 import로만 닿아
클라이언트 번들 가드(`check-client-bundle`·`check-react-client-bundle`)가 그대로 통과한다.

**트레이드오프.** 국기당 SVG 본문이 서버 번들에 더해진다(미얀마·캄보디아 등 큰 것 포함).

**재검토 시점.** 제품이 `cn`처럼 정치적으로 민감하거나 아직 없는 국기를 요구하면.

---

## D-045 — site-kit에 React 진입점 `@devslab/site-kit/react`를 둔다 (2026-11-09)

**결정.** `@devslab/site-kit`에 Solid 진입점과 같은 디자인의 React 진입점
`./react`를 추가한다. 첫 조각은 국기 `LocaleMenu`(Qooroo 랜딩이 막혀 있던
부분)이고, 같은 PR에 `SiteHeader`·`SiteFooter`·`ThemeToggle`·`MarketingShell`·
`LegalLayout`·`StatusBanner`·`NotFoundLayout`·`ErrorLayout`·섹션 원시 여섯
(`SectionBlock`·`SectionHead`·`HeroSplit`·`StepFlow`·`FeatureRows`·`PricingNote`)·
`OssProductMark`·`ConsentSettingsButton`을 둔다. props는 Solid와 같은 이름·같은
의미(`JSX.Element` 자리가 `ReactNode`), 클래스는 `styles.css`·`site-sections.css`
그대로다. Solid 출력은 바꾸지 않는다.

**왜 지금.** Next.js 16 + React 19 + `@devslab/dds-react` 제품이 셋이 됐다
(qoqo, JeongsanNow, Qooroo). 앞의 둘은 site-kit을 설치만 하고 import하지 않았다 —
마케팅 크롬이 Solid에만 있었기 때문이다. Qooroo는 국기 언어 메뉴와 로고 옆
현지화 워드마크(ko "쿠루", ja "クル", en 없음)가 필요했고, 마크업을 제품에 복사하는
대신 키트에 React 판을 두기로 소유자가 정했다. 2026-10-12의 미머지 브랜치
`sexysinny/shared-react-site-chrome`(별도 `dds-site-*` 클래스·국기 메뉴 없음·
한국어 고정)은 Solid와 다른 디자인이라 계승하지 않는다.

**어떻게 — 결정 셋.**
1. **국기 본문은 패키지 이름 경유 조건부 export.** React 진입 모듈은 본문을
   상대경로가 아니라 `@devslab/site-kit/react/flag-bodies`로 import하고,
   package.json이 조건별로 답한다 — `react-server`·`edge-light`·`workerd`·
   `worker`·`node`는 본문을 든 서버 파일, `browser`·`default`는 스텁. 컴포넌트
   모듈은 모든 레이어에서 같은 파일이어야 Next.js의 `"use client"` 참조가
   맞으므로, 레이어마다 갈라지는 것은 이 한 import뿐이다(D-020의 React판).
   서버가 `<symbol>` 스프라이트를 쓰고, 브라우저는 하이드레이션 때 서버가 쓴
   요소의 innerHTML을 그대로 넘겨받아 React가 패치도 경고도 하지 않는다.
   서버 HTML이 없으면(클라이언트 전용) 별도 청크를 가져온다.
2. **`@devslab/dds-react`에 의존하지 않는다.** 일반 의존성이면 모든 Solid
   제품에 React·Ark UI·가상화가 설치되고, 피어면 fixed 그룹에서 dds-react의
   minor가 site-kit의 major로 번진다(changesets는 피어 의존자를 major로 올린다).
   크롬이 쓰는 것은 버튼·아이콘 버튼·아이콘 셋뿐이라 dds-react/dds-solid와 같은
   마크업을 직접 그리고 글리프는 `@devslab/dds-icons`(이미 fixed 그룹)에서 읽는다.
   `react`는 선택 피어. `solid-js`도 site-kit의 선택 피어로 표시했지만, **React
   제품에도 Solid는 여전히 설치된다** — site-kit이 `@devslab/dds-solid`를 일반
   의존성으로 갖고(`styles.css`가 `@devslab/dds-solid/styles.css`를 import),
   dds-solid가 `solid-js`를 필수 피어로 요구하므로 npm·pnpm이 함께 깐다
   (`@ark-ui/solid` 등 포함). 디스크 설치만 늘 뿐 React 앱 번들에는 Solid 코드가
   들어가지 않는다(Next.js 빌드 실측). 분리는 아래 "고려사항".
3. **서버 컴포넌트가 넘길 수 있는 것만 받는다.** 진입 파일 첫 줄이
   `"use client"`이고 export는 컴포넌트와 타입뿐이다 — 거기서 export한 헬퍼는
   서버에서 클라이언트 참조가 되어 호출할 수 없다(첫 Next.js 빌드에서
   `localeHrefs`가 그렇게 실패). 함수와 메서드 든 객체는 서버→클라이언트
   경계를 못 넘으므로 `LocaleState`는 `{ locale, hrefForLocale }` 또는
   `{ locale, hrefs }`이고, `hrefs`는 코어 `localeHrefs(registry, fn)`로 만든다.
   레지스트리 prop 타입은 `LocaleList`(`{ LOCALES }`) — 레지스트리 자체도 맞고,
   서버에서는 `{ LOCALES: registry.LOCALES }`를 넘긴다(두 번째 빌드에서
   레지스트리의 메서드가 같은 이유로 실패).

**규칙 — Solid↔React 패리티.** 두 빌드는 모양을 `styles.css`·`site-sections.css`
한 곳에서만 받는다. 그래서 같은 props면 같은 요소 트리·클래스·ARIA·data 속성을
써야 하고, `tests/site-kit-react-hydration.test.mjs`의 패리티 테스트(CI
`verify:site-kit:ui`)가 국기 메뉴·select·헤더·푸터·셸·섹션 원시·레이아웃을 양쪽에서
같은 입력으로 렌더해 비교한다. 한쪽만 바꾸면 CI가 빨개진다(빌드된 React 출력의
클래스 하나를 바꿔 실패 확인). 무시하는 것은 하이드레이션 표식(data-hk·주석),
렌더마다 다른 메뉴 uid, React 전용 스프라이트 조회 속성뿐이다. 이 규칙이 아래
두 결정을 정했다.

**국기 메뉴는 `<details>`, `dds-react` `DropdownMenu`가 아니다 — 무JS 경로 유지.**
`DropdownMenu`는 Ark Menu를 클라이언트 전용 Portal에 그려 하이드레이션 전에는 열리지
않고, 항목이 `role="menuitem"`이 된다. 언어 목록은 크롤러가 따라가야 하는
`hreflang` 링크라(문서의 대체 언어) 메뉴 항목보다 내비게이션 링크가 맞고, 서버
HTML만으로 열리고 따라가져야 한다. 그리고 Solid가 `<details>`이므로 React만
바꾸면 패리티가 깨진다. 키보드: 네이티브 `<summary>`(Enter/Space)·Tab 순회·Escape가
닫고 트리거로 포커스를 돌려준다(헤더 메뉴는 그 Escape를 건너뜀). 화살표 키 순회는
없다 — 원하면 양쪽에 같이 넣는다.

**헤더·셸은 `dds-react` `TopNav`·`Layout` 위에 올리지 않는다 — 간극 기록.**
`TopNav`는 업무 화면의 그룹 내비(`dds-top-nav__group` 디스클로저, 레일 배지),
`Layout`은 콘솔 기하(rail·navigationPosition)다. 마케팅 헤더는 평평한 링크 +
워드마크 + 언어/테마/CTA 컨트롤이고, Solid `SiteHeader`도 `dds-solid`의 그것들을
쓰지 않는다. React만 그 위에 올리면 마크업이 갈라지고 site-kit이 dds-react에
의존하게 된다. 둘을 합치려면 마케팅 변형을 `dds-css`에 두고 네 프레임워크의
TopNav가 함께 받는 별도 결정이 필요하다 — 이 PR은 두 번째 구현을 만들지 않고
Solid의 마케팅 헤더를 그대로 옮겼다.

**`LocaleMenu`는 독립 컴포넌트.** `SiteHeader`가 내부에서 조립하는 바로 그 공개
export이고, 푸터·앱 화면(설정 페이지)에서 혼자 쓸 수 있도록 React판은 문자열 하나
(`messages: { localeLabel }`)만 요구한다.

**같이 들어간 것.** `styles.css`에 옵트인 `.site-brand__lockup`(마크와 워드마크를
한 중심선에) — `.site-brand`는 인라인이라 마크+텍스트가 텍스트 기준선에 붙어
낮게 보였다. 이미 배포된 제품의 로고 기하를 건드리지 않도록 기존 규칙은 그대로
두고 새 클래스로 둔다.

**검증.** jsdom 단위 54(국기 메뉴 단독 사용 포함·헤더 D-029 동작·푸터·섹션·export 규칙),
SSR 7, axe 2, 빌드된 dist에 대한 실제 Node 조건 테스트 5
(`tests/site-kit-react-hydration.test.mjs` — 서버는 본문, `--conditions=browser`는
스텁으로 해석; React 개발 빌드 하이드레이션 진단 0·스프라이트와 헤더 노드가 서버
것 그대로; 빈 스프라이트·클라이언트 전용은 청크로 채움; **같은 props에서 Solid와
React의 마크업이 동일** — data-hk·uid 접미사·dds-solid의 class 끝 공백만 정규화),
브라우저 번들 게이트 `scripts/check-react-client-bundle.mjs`(header-only 20.5 kB,
gzip 7.0 kB, 본문 없음 + 조건 매핑 표). 팩한 tarball로 Next.js 16.4.5(Turbopack)
앱을 빌드해 서버 컴포넌트 페이지 4개 로케일이 프리렌더되고, HTML에 스프라이트가
있고, 본문 청크는 하이드레이션 때 요청되지 않음을 실측, 1280/375·라이트/다크
스크린샷 확인.

**아직 아닌 것.** React `ConsentBanner`(포커스 가둠 대화상자 — 마크업이 아니라
동작이고 이 진입점은 dds-react에 의존하지 않으므로, 대화상자 원시를 어디서
가져올지 따로 정한다)와 `RequestAccessForm`. `@devslab/site-kit/tanstack-start`에
대응하는 Next.js `Metadata` 어댑터. 기존 Solid `dist/*.d.ts`가 `../core/*.mjs`를
가리켜(패키지 루트에 `core/` 없음) `skipLibCheck` 소비자에서 해당 타입이 `any`로
풀리는 잠복 결함 — React 선언은 패키지 자기 이름으로 import해 피했고, Solid 쪽은
이 결정 밖의 후속.

**다음 — 정책 문서(admin.devslab.kr v3).** 약관·개인정보처리방침은
`GET https://admin.devslab.kr/api/public/policies/v3/services/{serviceId}/{slug}/{locale}`
(schemaVersion 3)에서 온다. 지금 사본이 둘이다 — JeongsanNow
`src/server/public-policy.ts`(zod 스키마·크기 상한·타임아웃) +
`src/components/public-policy-page.tsx`, qoqo `apps/web/src/server/legal-display-publication.ts`
+ `src/preview/LegalDocument.tsx`. Qooroo가 세 번째 소비자가 되면(LinqKit D-118
"쓰는 순간 올린다") 프레임워크 중립 v3 클라이언트를 site-kit 코어로, `PolicyDocument`
렌더러를 `./react`(그리고 `./solid`)로 올린다. 두 사본을 대조해야 하는 추출이라 이
PR 밖이다. 그동안 `SiteFooter`의 `links`는 제품의 Admin 기반 `/terms`·`/privacy`
페이지를 가리키고 개인정보처리방침에 `emphasis: true`(D-029).

**고려사항 — React 제품에서 Solid 설치를 걷어내기(언젠가).** `styles.css`가
`@devslab/dds-solid/styles.css` 대신 `@devslab/dds-css`를 직접 import하게 하고,
`@devslab/dds-solid`를 일반 의존성에서 선택 피어로 내리면 React 제품에
Solid·Ark Solid가 깔리지 않는다. 대신 모든 Solid 제품이 dds-solid를 직접
설치해야 하므로(설치 방식 변경) 소유자 결정과 별도 PR이 필요하다. 지금은 설치
용량 문제일 뿐이라 보류(소유자, 2026-11-09).

**재검토 시점.** React 제품이 동의 바를 필요로 할 때(대화상자 원시 결정),
또는 dds-react가 fixed 그룹에서 빠질 때(피어로 바꿀 수 있다).

---

## D-044 — 소비는 npm 의존성으로, 빌드 산출물의 커밋 사본은 폐기한다 (2026-11-03)

**결정.** D-009를 대체한다. 패키지는 공개 npm에 발행되고 있으므로
(`@devslab/dds-*`, 이 시점 0.29.2) 소비자는 빌드 산출물(`tokens.css`·
`tailwind/preset`·`palette.json`·`tokens.ts` 등)의 **커밋된 사본을 들지 않고
패키지를 설치한다**. 소비자가 자기 공개 경로에 파일 형태로 필요하면 **빌드
시점에 node_modules에서 복사**하고 그 결과물은 커밋하지 않는다(gitignore).

**첫 소비자 — devslab.kr (jlc488/devlab.kr#114, 2026-11-03).**
`@devslab/dds-tokens`·`dds-css`·`dds-icons`·`dds-react`를 **정확히 `0.29.2`로
고정**해 설치. 빌드 스크립트 `scripts/dds-assets.mjs`가
`public/dds/{tokens.css,dds.css,icons.js}`와 `src/styles/dds/palette.json`을
node_modules에서 써 내며 전부 gitignore. `globals.css`는
`@devslab/dds-tokens/tokens.css`를 import, `tailwind.config.js`는
`@devslab/dds-tokens/tailwind/preset`을 require. Dependabot이 주간 bump PR을
연다. 옛 사본 `src/styles/dds/tokens.css`·`preset.cjs`와 동기화 스크립트
`scripts/sync-dds-tokens.mjs`는 삭제됐다.

**남는 손동기화 — 페이지 사본이지 산출물 사본이 아니다.** devslab.kr의
`/dds/`·`/dds/components.html`·`/dds/icons.html`은 이 레포 `preview/*.html`
세 장의 사본이고, devslab 쪽 `scripts/sync-dds-showcase.mjs`가 devslab 자체
소셜 메타를 끼워 복사한다. 이것은 어느 npm 패키지에도 들어 있지 않은
**쇼케이스 페이지**의 사본이라 이 결정의 범위 밖이며 그대로 둔다
(backlog P2 4번 — preview를 고치면 devlab.kr에서 그 스크립트를 다시 돈다).

**다른 소비자 — 이 시점의 상태.** `scripts/check-consumers.mjs`가 아직
추적하는 사본은 asklinq 하나: `apps/api/src/dds/tokens.ts`(dist `tokens.ts`의
사본, 재동기화는 cp). 2026-11-03 로컬 체크아웃에 그 파일이 그대로 있고
(2026-09-01 자, 같은 날 체크 실행에서 0.29.2 dist 대비 낡음으로 보고됨),
같은 레포의 `apps/web-next`는 `@devslab/dds-css`·`dds-icons`·
`dds-solid`를 이미 npm으로 소비한다. `apps/api` 전환은 asklinq 레포의 몫이고
이 결정은 그것을 지시만 한다 — **전환됐다고 기록하지 않는다.** 전환되면
그 엔트리와 스크립트·`check:consumers`를 함께 지운다.

**근거.** D-009의 근거 두 가지(발행 미결, GitHub Packages 소비의 토큰
시크릿)가 모두 사라졌다 — 공개 npm은 Cloudflare Workers Build에서 시크릿
없이 설치된다. 정확 핀 + Dependabot이면 "어느 버전을 보고 있는가"가
package.json 한 줄에 적히고, 사본 모델에서 손으로 하던 diff 리뷰는 bump
PR의 diff가 된다. 소비자가 늘어도 사본은 늘지 않는다.

**트레이드오프.** 소비자는 DDS 변경을 즉시 보지 않고 발행·bump를 거쳐
본다(의도된 지연 — 발행이 곧 계약). 정확 핀이라 bump PR을 머지하지 않으면
뒤처지며, 그것은 이 레포의 체크가 아니라 Dependabot 큐가 알린다. 빌드 시점
복사는 빌드가 node_modules를 읽을 수 있다는 전제를 둔다(devslab에서 실측
통과).

**재검토 시점.** asklinq `apps/api` 사본이 사라질 때 — `check-consumers`
삭제. 소비자 공개 경로가 패키지 파일을 직접 서빙할 수 있게 되면 빌드 시점
복사도 불필요.

## D-043 — 진행 중인 버튼은 크기가 그대로다: 라벨은 숨기고 스피너는 가운데 겹친다 (2026-10-20)

**맥락.** Button은 loading(`aria-busy="true"`)이면 `.dds-spinner`를 라벨 옆 흐름에 넣었다. 버튼이
스피너+간격(약 24px)만큼 넓어져 진행 표시가 뜰 때마다 옆 요소가 밀리고, 줄바꿈된 라벨은 한 줄이
더 생겨 상자가 커졌다(소비 제품 실측: Admin·Contract·Accounts·pay-ui·notify-ui에서 표 열 2~10px
이동, 좁은 화면 알림 상자 58→93px). 제품들은 평상시에도 스피너 자리를 비워 두는 보정
(`dl-pay-spinner-room` 등)으로 피하려 했지만, 같은 화면의 다른 버튼과 크기가 달라지는 새 불일치를
만들었다. 소유자 결정(2026-10-20): DDS 버튼에서 고친다.

**결정.**
- 진행 중에도 버튼 상자는 라벨이 정한 그대로다. 라벨은 흐름과 접근성 트리에 남겨 접근 가능한
  이름이 바뀌지 않게 하고 그리지만 않는다. 글자는 채움(`-webkit-text-fill-color`)을 투명하게,
  요소 자식(아이콘 등)은 `opacity: 0`. 스피너는 흐름에서 빼 버튼 가운데에 겹친다
  (`position: absolute; inset: 0; margin: auto`, `.dds-btn`에 `position: relative`). 스피너 색은
  여전히 `currentColor`라 버튼 글자색(소비자가 덮어쓴 색 포함)을 따른다.
- 마크업은 바뀌지 않는다. 텍스트와 `.dds-spinner`를 바로 자식으로 둔 기존 마크업, `<a class="dds-btn">`,
  React·Solid `Button`(코드 변경 없음)이 그대로 새 동작을 얻는다.
- loading은 흐리게 하지 않는다. `opacity: 0.45`는 다시 disabled 전용이고, `[disabled]`가 함께 있어도
  (프레임워크 Button은 둘 다 붙인다) 진행 중 버튼은 `opacity: 1`이다. 포인터 차단·`cursor: not-allowed`·
  disabled 의미는 그대로다. IconButton의 loading도 같은 규칙이다. IconButton은 원래 아이콘을 스피너로
  바꾸지만 상자 크기가 고정이라 크기는 이미 변하지 않았다.
- 강제 색상 모드는 투명한 글자와 스피너의 투명한 윗부분까지 시스템 색으로 칠해, 숨긴 라벨이 다시 보이고
  스피너는 멈춘 듯한 고리가 됐다(수정 전 실측). 진행 중 버튼은 `forced-color-adjust: none`으로 빠져
  시스템 색으로 직접 칠한다(면 `ButtonFace`, 테두리 `GrayText`, 스피너 `ButtonText`). 빠진 버튼의 배경
  전환은 강제되지 않던 브랜드 색을 잠깐 보여 주므로 전환을 끈다. 단독 스피너도 강제 색상에서는
  `CanvasText`로 직접 칠해 틈을 유지한다.
- 모션 감소: `base.css`의 전역 규칙(`:root [class^="dds-"]`, 애니메이션 0.01ms·1회)이 스피너도 멈추고
  있었다. 스피너 문서와 백로그가 말한 "멈추지 않고 느려진다"와 반대였다. `spinner.css`가 같은 명시도
  (`:root .dds-spinner`)로 뒤에서 1600ms·무한 반복을 되찾는다.

**흐림을 뺀 근거(대비 측정).** 라벨을 숨기면 그려지는 것은 스피너뿐이다. 0.45 흐림에서 스피너 대
버튼 바탕(WCAG 1.4.11 그래픽 객체 3:1): 라이트 primary 2.09·ghost 1.96·danger 2.29·secondary 3.18,
다크 primary 2.42·ghost 2.93·danger 2.25·secondary 4.35(`bg.default` 위, `bg.subtle` 위도 같은 수준).
IconButton danger는 2.29(라이트)·2.25(다크). 흐리지 않으면 5.13~19.9이다. 1.4.11은 비활성 컴포넌트를
면제하지만, 여기서 스피너는 "진행 중"을 알리는 유일한 표시라 면제로 다루지 않았다. 진행 중 버튼은
흐린 disabled 버튼(라벨이 보임)과도 스피너로 구분된다.

**반려한 대안.**
- 글자색을 사용자 정의 속성(예: `--dds-btn-color`)으로 옮기고 진행 중에는 `color: transparent`, 스피너는
  그 속성 색 — 새 공개 API가 생기고, 소비자가 `color`를 덮어쓴 버튼에서 진행 중 스피너만 변형 기본색으로
  돌아간다. 글자 채움만 투명하게 하면 `currentColor`가 그대로라 그럴 일이 없다.
- 라벨을 `<span>`으로 감싸 숨기기 — 아이콘과 글자 사이 flex `gap`과 `.dds-btn > svg` 같은 소비자 셀렉터가
  달라지고, 직접 마크업을 쓰는 소비자는 여전히 고쳐지지 않는다.
- 평상시에도 스피너 자리를 비워 두기(제품들의 보정) — 같은 화면의 다른 버튼과 폭이 달라진다.
- `visibility: hidden`·`display: none`으로 라벨 숨기기 — 접근성 트리에서 빠져 이름이 사라진다.
- 흐림 유지 — 위 대비 수치.

**검증.** `tests/browser/button.spec.ts`(+ `tests/fixtures/components/{react,solid}/button.tsx`)가
React·Solid 각각 Button 4변형×3크기×3내용(라벨·아이콘+라벨·줄바꿈 라벨)과 IconButton 3변형×3크기를
평상시와 진행 중으로 잰다. 프레임워크 Button이 만들지 않는 직접 마크업은 프레임워크 없는 고정 화면
(`tests/fixtures/components/solid/button-markup.ts`)이 4변형×3크기×5모양으로 잰다: `disabled` 없는
`aria-busy`, 스피너가 글자 뒤, 문서의 `aria-busy`+`disabled`, `<a class="dds-btn" href>`, 라벨 속
이모지. LTR·RTL에서 상자와 옆 요소 위치가 같고(0.01px 미만), 스피너 중심이 버튼 중심과 같고(0.5px
미만), 접근 가능한 이름이 그대로이고, 모든 진행 중 버튼을 포인터로 눌러도 동작하지 않는다(직접
마크업은 `disabled`가 없어 CSS의 `pointer-events`만이 막는다). 실제 스크린샷 픽셀로 라벨 영역에
아무것도 그려지지 않고(채널 차 8 이하), 스피너 대비가 3:1 이상이고, 고리의 틈이 열려 있다 — 라이트·
다크·강제 색상 각각. 강제 색상에서도 상자와 옆 요소 위치가 같고, 진행 중 버튼은 색 전환이 없다.
모션 감소에서 스피너는 무한 반복·감속이다. 터치(거친 포인터)에서 44px 높이와 같은 상자를 유지한다.
고치기 전 CSS로 React·Solid 테스트 12개와 직접 마크업 테스트 6개가 모두 실패했다. 진행 중 규칙에서
`pointer-events: none`만 지우면 직접 마크업의 포인터 테스트 2개(LTR·RTL)가 실패하고(48회 눌림),
강제 색상 진행 중 규칙에 `font-variant-emoji: normal`을 넣으면 강제 색상 테스트가 이모지 12사례에서
실패한다. 단위 테스트(React·Solid)는 진행 중 접근 가능한 이름·disabled·`aria-busy`·클릭 차단을
고정한다. 이번 변경은 마크업을 바꾸지 않아 고치기 전 코드에서도 통과하지만, Button이 라벨을
스피너로 바꾸게 하면 실패함을 확인했다.

**트레이드오프.**
- 진행 중에는 어떤 버튼인지 글자가 보이지 않는다(스피너만). 같은 줄의 다른 버튼은 라벨이 보이고
  위치는 그대로라 구분된다.
- 진행 중 라벨을 바꾸는 소비자("저장" → "저장 중…")는 숨은 글자의 폭이 바뀌어 여전히 크기가
  바뀐다. 문서는 라벨을 그대로 두라고 안내한다. DDS 안의 site-kit `RequestAccessForm`도 같이 고쳤다:
  보내는 동안 버튼은 `messages.submit`을 유지하고 `messages.submitting`은 폼의 상태 영역
  (`aria-live`)에 보이고 읽힌다. Storybook·`preview/components.html`의 진행 중 예시 라벨도 평상시
  라벨("저장")로 맞췄다.
- `.dds-btn`에 `position: relative`가 붙어 버튼 안 절대 위치 요소의 기준이 버튼이 된다.
- 바로 자식인 글자 속 컬러 이모지는 Chromium에서 채움 투명으로 함께 숨는 것을 확인했고, 다른 엔진은
  확인하지 않았다. 요소로 감싼 이모지는 `opacity: 0`으로 어디서나 숨는다.
- 강제 색상의 이모지 표기(2026-10-20 실측, "저장 ✅" primary): Chromium 151·Chrome 155·Edge 155는
  강제 색상이면 `forced-color-adjust`와 상관없이 계산값 `font-variant-emoji: text`로 흑백 표기를
  써서, 진행 중 버튼(`forced-color-adjust: none`)도 평상시와 폭이 같다(72.56px). Firefox 153은 강제
  색상에서도 컬러 표기를 유지해 역시 같다(77.85px). 진행 중 규칙에 `font-variant-emoji: text`를
  넣자는 안은 반려했다 — Chromium에서는 바뀌는 것이 없고, Firefox에서는 진행 중에만 흑백이 되어
  폭이 약 5px 바뀐다(77.85→72.82px). 강제 색상 테스트가 이모지 사례의 상자를 잰다.
- 강제 색상에서 진행 중 버튼은 OS 대신 DDS가 시스템 색으로 칠한다.

**재검토 시점.** 진행 중에도 라벨을 보여 달라는 제품 요구가 생길 때, Safari·Firefox에서 채움
투명으로 숨지 않는 글자(컬러 이모지 등)가 실제 화면에서 나올 때, 또는 강제 색상에서
`forced-color-adjust: none`이 이모지 표기를 바꾸는 엔진이 나올 때(강제 색상 테스트가 실패한다).

**English.** A loading Button keeps the box its label gives it: the label stays in the layout and
the accessibility tree (same accessible name) but is not painted (transparent text fill, element
children at opacity 0), and the spinner is centred over it. Markup and the React/Solid components
are unchanged. Loading is no longer dimmed (Button and IconButton), even with `[disabled]`: at 0.45
the spinner fell to about 2:1 against the button. Forced colors paint the loading button and the
spinner in system colors without a transition, and reduced motion now slows the spinner instead of
stopping it. site-kit `RequestAccessForm` keeps its submit label while sending and shows
`messages.submitting` in its status region instead.

---

## D-042 — D-041의 다섯 컴포넌트를 React에도 둔다, reset 복원은 task로 (2026-10-20)

**결정.** `@devslab/dds-react`에 `TimePicker`, `DateRangePicker`, `MonthPicker`, `SegmentedControl`,
`NumberInput`을 Solid와 같은 props·값 계약·DOM 클래스·CSS로 추가하고 같은 상세 경로를 연다. D-041의 Solid
전용 예외는 끝났다. `tests/component-entries.test.mjs`의 `solidOnlyPaths`를 지웠고, 브라우저 사례는 React·Solid
모두에서 돈다.

- React TimePicker는 React Choice에 Solid와 같은 선택적 훅을 더해 만든다. 입력 글자는 Choice가 갖고 TimePicker는
  `onDraftChange`로 따라 읽는다(키마다 React 상태를 돌리면 빠른 입력이 섞인다).
- React 쪽에서 Solid와 다르게 해야 했던 것: DateRangePicker·MonthPicker는 Ark가 팝업을 닫은 뒤 한 렌더 늦게
  달력 버튼으로 초점을 옮기므로 입력칸 초점을 두 프레임 뒤에 한 번 더 준다. NumberInput 입력칸은 비제어로 두고
  바뀔 때만 글자를 쓴다(제어 입력은 한글·일본어 조합을 덮어쓴다). 글자 거르기는 네이티브 `beforeinput`을 쓴다.
- **폼 reset 복원은 task(`setTimeout`).** React Choice와 Input, Solid Input도 Solid Choice·NumberInput(D-041)처럼
  옮겼다. reset 버튼을 누르면 microtask가 브라우저가 컨트롤을 비우기 전에 돌아 복원값이 지워졌다. 브라우저
  사례가 reset 버튼으로 TimePicker·NumberInput·SelectPicker와 제어 Input을 확인한다.

**검증.** 두 프레임워크의 단위·SSR·axe, React 18/19와 Solid 새 tarball 소비자의 SSR·hydration, 실제 브라우저에서
React·Solid 같은 사례(키를 하나씩 누르는 입력 포함), React·Solid 화면 픽셀 비교(1280/390px, 라이트/다크, 차이 0).

**English.** React gets the five D-041 components with the Solid contracts, ending the Solid-only exception. React
Choice/Input and Solid Input now restore after a native form reset on a task, as Solid Choice/NumberInput already did.

---

## D-041 — 시간·기간·월·세그먼트·숫자 입력을 Solid에 먼저 둔다 (2026-10-20)

**결정.** `@devslab/dds-solid`에 `TimePicker`, `DateRangePicker`, `MonthPicker`, `SegmentedControl`,
`NumberInput`을 루트와 상세 경로(`/time-picker`, `/date-range-picker`, `/month-picker`,
`/segmented-control`, `/number-input`)로 추가한다. D-039는 Solid·React에 같은 계약을 함께 두지만 이번에는
Solid에만 먼저 낸다. React 동등 구현은 후속 작업이며, 그때까지 `tests/component-entries.test.mjs`의
`solidOnlyPaths`와 `components.spec.ts`의 Solid 전용 블록이 이 예외를 드러낸다.

- TimePicker는 Combobox 엔진(`internal/choice.tsx`)에 선택적 훅(일치 규칙·blur 확정·트리거 내용·선택 항목
  가운데 정렬·폼 reset 전 호출)을 더해 만든다. 기본값은 모두 꺼져 있어 Combobox·SelectPicker 동작은 그대로다.
  값은 24시간 `HH:MM`이고 `HH:MM:SS`는 `HH:MM`으로 보여 줄 뿐 사용자가 바꾸기 전엔 다시 쓰지 않는다.
  간격(기본 10분)에 맞지 않는 기존 값과 끝까지 입력한 시간은 목록의 제자리에 선택지로 넣는다.
- DateRangePicker는 `{ start, end }`(각각 `YYYY-MM-DD` 또는 `""`), MonthPicker는 `YYYY-MM`이다. 기간의 폼
  제출은 `startName`/`endName` 두 값이다. 두 컴포넌트는 내부 CalendarView를 공유한다(월 보기·프리셋 추가).
- SegmentedControl은 Ark SegmentGroup(라디오 의미), NumberInput은 Ark NumberInput이며 값은 `number | null`
  (빈 칸은 0이 아니라 null), 폼에는 서식 없는 숫자를 제출한다.
- 새 컴포넌트의 아이콘은 인라인 SVG다. 상세 경로가 공유 `Icon`을 가져오면 Rollup이 아이콘 전체를 공유 청크로
  옮겨 `verify:solid:release`의 dds-icons 외부화 검사가 실패한다(DatePicker의 달력 아이콘과 같은 이유).

**같이 고친 것.** `.dds-choice-control`이 42px였다(테두리 안쪽에 40px 최소 높이). Input·DatePicker는 40px라
같은 행에 놓으면 2px 어긋났다. 이제 컨트롤이 40px를 갖고 내부 부분이 늘어난다(Solid·React 공통 dds-css). 비어 있는 상태 줄도 흐름에서 빼서(live region은 유지) 필드 전체가 Input보다 4px 길어지지 않게 했다. 아래 정렬 그리드에서 SelectPicker만 4px 위로 올라가던 원인이다.
Solid의 DatePicker 입력칸에 DDS 입력 모양을 입혔다(전에는 브라우저 기본 입력이었다).
Solid Combobox·SelectPicker(그리고 TimePicker)와 NumberInput의 폼 reset 복원을 microtask에서 task(`setTimeout`)로
옮겼다. reset 버튼을 누르면 리스너가 끝난 직후 microtask가 먼저 돌고 그 뒤에 브라우저가 컨트롤을 비우므로, 복원한
값이 지워졌다(`form.reset()`을 스크립트로 부르는 jsdom 테스트는 순서가 달라 이를 못 봤다). 같은 패턴이 남은 Solid
Input과 React Choice·Input은 후속 작업이다.

**근거.** FM-dental(Solid)이 관리자 화면의 시간 칸 7곳을 브라우저 기본 time 드롭다운으로 쓰고 있었고, 기간
조회 화면 6곳 이상이 날짜 칸 두 개, 청구 월은 자체 MonthInput, 토글 버튼 묶음 13곳이 `aria-pressed`를 손으로,
숫자 4곳이 기본 number 칸이었다. 소비자가 Solid뿐이라 React를 함께 만들면 검증되지 않는 표면만 늘어난다.

**검증.** 컴포넌트별 jsdom 테스트, axe(열린 목록·달력 포함), SSR, 새 tarball 소비자의 SSR·hydration(서버 DOM
유지와 상호작용 1회씩), 실제 브라우저 사례(Solid 전용: 키보드·필터·직접 입력·대화상자 안 Escape 한 겹·1280/390px
에서 이웃 컨트롤과 높이·모서리 일치·목록이 화면 안에 있음).

**트레이드오프.** React 소비자는 당분간 새 컴포넌트를 쓸 수 없다. TimePicker는 12시간제 표시와 min/max가 없다.

**English.** Add TimePicker, DateRangePicker, MonthPicker, SegmentedControl and NumberInput to dds-solid first
(a D-039 exception; React parity is a follow-up, marked by Solid-only test lists). TimePicker reuses the Combobox
engine through opt-in hooks. New subpaths inline their icons so the shared icon set stays in the root bundle.
Choice controls are now 40px like Input and DatePicker, and Solid DatePicker's input gets the DDS input style.

---

## D-040 — 실행 중 동작은 키로 추적한다: `createPendingAction` / `usePendingAction` (2026-10-19)

**결정.** 화면에서 지금 어떤 동작이 실행 중인지를 기억하는 헬퍼를 Solid(`createPendingAction`)와
React(`usePendingAction`)에 같은 계약으로 둔다. 버튼마다 키를 주고 `is(key)`는 그 버튼의
진행 표시에, `busy`는 나머지 컨트롤 잠금에 쓴다. `run(key, task)`는 작업이 끝나면 성공·실패와
관계없이 상태를 지우고 오류는 호출자에게 넘긴다. 다른 동작이 실행 중이면 시작하지 않고,
`{ replace: true }`면 실행 중인 것을 abort하고 새 것이 이긴다(목록 다시 불러오기). 작업은
`AbortSignal`을 받으며 이 signal은 `reset()`, 대체한 새 실행, 컴포넌트 정리 때 abort된다.
늦게 끝난 실행은 새 동작의 상태를 지우지 못한다. Button은 바꾸지 않는다. `loading`은 그대로
버튼 하나의 표시이고, 어느 버튼인지는 이 헬퍼가 정한다.

**근거.** FM-dental에서 가입 승인 모달이 반려·승인 둘 다에 같은 바쁨 값을 넘겨, 한 번 누르면 두
버튼이 함께 돌았다. 같은 버그가 13개 화면에 있었고(fm-dental #156·#157·#159), 각 화면이
`busy` 불리언과 실행 중 키를 따로 손으로 들고 있었다. 둘은 어긋날 수 있다. 다섯 화면은 늦게 온
응답이 새 화면을 덮지 않도록 요청 번호나 "아직 살아 있음" 플래그까지 따로 구현했다. Button의
`loading`만으로는 "어느 버튼인지"를 표현할 수 없어 이 실수를 막지 못한다. 키 하나에서 `is`와
`busy`를 모두 파생하면 "모두 돌기"를 쓸 방법이 사라진다. 요청 번호 대신 웹 표준 `AbortSignal`을
주면 화면은 await 뒤 `signal.aborted`만 보면 되고, signal을 `fetch`에 그대로 넘길 수도 있다.
React는 상태가 다음 렌더에 반영되므로 같은 이벤트 루프의 두 번째 클릭은 ref로 막는다.

**검증.** 양쪽 단위 테스트 7개씩: 실행 키만 표시, 실행 중 두 번째 시작 무시, replace가 이전
signal을 abort하고 새 실행이 이김, 실패 시 정리와 오류 전달, reset이 signal을 abort하고 늦은
완료가 새 동작을 지우지 못함, 정리/언마운트 때 abort, 실제 Button 두 개 중 누른 쪽만
`aria-busy`(React는 StrictMode와 같은 턴의 두 번째 클릭 포함). 보호 장치 여덟 곳을 하나씩
지우면 각각 해당 테스트가 실패하는 것을 확인했다.

**트레이드오프.** 하나의 헬퍼는 한 번에 하나의 동작만 추적한다. 서로 독립적으로 동시에 도는
작업(예: 여러 행의 동시 업로드)은 헬퍼를 따로 둔다.

**English.** Track the running action by key in both frameworks with one contract: `is(key)` drives
that control's progress, `busy` locks the rest, `run` clears on settle and ignores a second start
unless `replace` is set. The task gets an `AbortSignal` that aborts on `reset()`, on a replacing
run and on disposal, replacing hand-written request counters and mounted flags. Button is unchanged.

---

## D-039 — 프레임워크 이름과 공유 입력·선택·날짜 계약 (2026-10-18)

**결정.** `@devslab/dds-solid`와 `@devslab/dds-react`를 유지하고 input, combobox,
select-picker, dropdown-menu, popover, calendar, date-picker 상세 import 경로를
같은 구현에 연결한다. Solid 테이블의 정식 이름은 `@devslab/dds-table-solid`이며
기존 `@devslab/dds-table`은 같은 버전·구현·타입의 호환 재노출로 유지한다.

Input/InputGroup은 검색을 포함한 일반 네이티브 입력과 주변 슬롯을 담당한다.
Combobox/SelectPicker의 선택 ID·폼·외부 검색·고정 높이 가상화 계약을 양쪽에
맞추고, 프레임워크별 내부 CalendarView를 독립 Calendar와 DatePicker가 공유한다.
직접 입력의 invalid draft와 YYYY-MM-DD 저장 계약은 유지한다.

**근거·검증.** 소비 제품의 직접 primitive 구현을 줄이고 DDS가 접근성·포커스·폼
동작을 책임진다. 모달 안의 팝업은 해당 모달 DOM에 연결하며 Escape는 한 레이어만
닫는다. 하위 메뉴 등록은 StrictMode 재마운트와 RTL을 포함해 검증한다. 양쪽
단위·SSR, 30개 실제 브라우저 사례, React 18/19·Solid의 fresh tarball 설치와
hydration 검사를 통과했다. FM-dental은 변경하거나 검증하지 않는다.

**트레이드오프.** 일차 범위는 단일 선택과 최소 40px 고정 행이다. 가변 행·그룹
가상화·범위/복수 날짜·일정 관리 달력은 후속 범위다. 팩토리나 별도 범용 오버레이
엔진을 추가하지 않는다. 상세 설계와 사용법은
`superpowers/specs/2026-10-17-dds-components-and-packages-design.ko.md`와
`components-input-choice-calendar.ko.md`에 기록한다.

**English.** Keep framework packages and component subpaths, explicitly name the Solid
table package, and retain its legacy re-export. Share general input, single-choice and
date contracts across Solid and React; share CalendarView within each framework.
Native form semantics, modal accessibility and fresh-package hydration are verified.

## D-038 — React는 Ark UI, React 테이블은 AG Grid Community를 얇게 감싼다 (2026-10-11)

`@devslab/dds-react`는 기존 DDS 공개 컴포넌트와 디자인을 React에 제공하며,
복합 컴포넌트의 상태·키보드·포커스 동작은 Ark UI가 담당한다. React 18.3/19를
peer dependency로 받고 토큰·CSS·아이콘을 기존 패키지와 공유한다.

`@devslab/dds-table-react`는 AG Grid Community의 React 컴포넌트를 감싼다.
DDS는 기본 테마·밀도·접근성 이름과 서버의 준비 영역을 제공하고, 엔진 옵션은
`gridProps`, 실제 API는 `gridRef`로 전달한다. 그리드 본문은 마운트 후 생성된다.
현재는 여러 엔진을 공통 API로 통합하는 팩토리를 만들지 않는다. 기존
SolidJS `dds-table`과 FM 프로젝트는 이번 작업에서 변경하지 않는다.

새 패키지는 기존 Changesets 버전 그룹에 포함한다. DOM 테스트뿐 아니라
실제 브라우저의 포커스·정렬·편집·열 조절·테마·접근성과 신규 tarball 소비자의
SSR/hydration 검증을 CI와 배포 게이트로 유지한다.

## D-037 — DDS API 안에서 Ark UI 동작을 사용하고 의존성을 크레딧으로 명시 (2026-10-08)

**결정.** DDS의 공개 컴포넌트 API와 시각 토큰은 유지하고, 복합 컴포넌트의 접근성·키보드·포커스 동작은 내부에서 Ark UI로 연결한다. 소비자는 DDS를 계속 import하고 Ark의 details 객체 대신 기존 DDS 콜백 값을 받는다. 네이티브 버튼과 select의 계약은 유지한다. 별도 Ark 래퍼 패키지는 만들지 않는다.

**크레딧.** 사용자의 명시적 요청에 따라 DDS 페이지에 `Built with Ark UI · Designed by DevsLab`와 공식 링크를 추가한다. Ark UI는 headless 동작 라이브러리이므로 `inspired by Ark Design`보다 실제 의존성과 디자인 소유권을 정확히 설명한다. D-016의 외부 참고 크레딧 제한은 실제 사용 의존성의 크레딧에 한해 이 결정으로 대체한다.

**검증 기준.** controlled/uncontrolled 상태, 동적 disabled, 탭 패널 인스턴스 유지, 네이티브 폼 제출, Dialog 포커스 복원과 외부 상호작용, 타이머 정리, SSR과 접근성을 확인한 후 소비 프로젝트에 적용한다. 이 결정은 npm 발행이나 운영 사이트 배포 승인을 포함하지 않는다.

## D-036 — 헤더 가운데 정렬은 들어갈 때만: 양옆 칸은 내용 아래로 줄지 않는다 (2026-10-06)

**결정.** `.site-header__inner`의 열 템플릿을 `minmax(0, 1fr) auto minmax(0, 1fr)`에서 `minmax(max-content, 1fr) auto minmax(max-content, 1fr)`로 바꾼다. 양옆(브랜드·액션)이 다 들어가면 두 fr 칸이 똑같이 나뉘어 내비는 전처럼 정확히 가운데다. 한쪽이 남은 폭의 절반보다 크면 그 칸은 자기 내용 폭을 지키고, 내비가 모자란 만큼만 반대쪽으로 비켜난다. 그래도 모자라면 내비가 줄을 바꾼다. 양보 순서는 **가운데 → 내비 한 줄**이고, 브랜드와 액션은 줄지도 덮이지도 않는다.

**계기.** VisionLinq 독일어(`/de`, 1440×900, 라이트·다크)에서 마지막 내비 링크 "API-Dokumentation"이 국기 버튼 밑에 깔려 "API-Dokumentatio"로 읽혔다(프로덕션 재현). VisionLinq의 액션은 국기 44 + 테마 40 + 로그인 7rem + CTA 9rem + 간격 = 364px로 고정이다(로케일이 바뀌어도 국기·테마 자리가 움직이지 않게 한 제품 결정). 0을 최소로 둔 fr 칸은 헤더 1120px에서 (1120 − 내비 436 − 간격 32) / 2 = 325.9px를 받았고, `justify-self: end`인 364px 액션은 38px을 왼쪽으로 넘쳐 16px 간격을 지나 링크 위에 칠해졌다. 14개 로케일을 재 보니 독일어만이 아니었다: 1440px에서 프랑스어·독일어·포르투갈어·스페인어가 덮였고 인도네시아어는 간격이 8.5px로 줄었으며, 1024px에서는 영어·힌디어·베트남어·인도네시아어·태국어·프랑스어·독일어·포르투갈어·스페인어가 덮이고 일본어·아랍어는 간격이 2.6·5.4px로 줄었다 — 멀쩡한 것은 한국어와 중국어 둘뿐이었다. VisionLinq의 시각 기준선은 en·ko·ar만 찍어 아무도 못 봤다.

**근거.**
- **기하학적으로 둘 다는 불가능하다.** 내비를 가운데 두려면 `2 × max(브랜드, 액션) + 내비 + 2 × 간격`이 필요한데 독일어는 1208px로 헤더(1120px)보다 크다. 무엇이든 양보해야 하고, 덮는 것은 유일하게 틀린 양보다. 가운데에서 38px 비켜난 내비는 눈치채기 어렵지만 반쯤 가려진 링크는 바로 보인다.
- **`auto`(=`1fr`)가 아니라 `max-content`.** `.dds-btn`은 `white-space: normal; overflow-wrap: anywhere`라 min-content가 글자 하나 폭이다. `minmax(auto, 1fr)`이면 같은 상황에서 액션 칸이 min-content까지 줄어 CTA 라벨이 64px 헤더 안에서 글자 단위로 부서진다. 양옆을 내용 폭으로 지키고 내비를 움직이는 쪽이 VisionLinq chrome.css가 적어 둔 의도("번역된 내비 라벨이 줄어들고 국기·테마 자리는 움직이지 않는다")와도 맞다.
- **들어갈 때는 아무것도 바뀌지 않는다.** fr 계산에서 각 칸의 기본 크기가 같은 몫 이하이면 두 칸은 그 몫을 똑같이 받는다. 기존 "현지화된 액션 폭이 바뀌어도 내비는 가운데" 테스트와 "64px 한 줄, 링크 가운데" 테스트가 수정 뒤에도 그대로 초록이다.

**테스트.** `tests/browser/site-kit.spec.ts`에 VisionLinq 독일어 헤더 모양의 고정 폭 픽스처(브랜드 118px, 링크 100px × 4, 액션 364px — 러너 폰트와 무관한 기하)를 LTR·RTL × 1440·1024·800px로 돌린다: 모든 링크가 브랜드와 액션에서 간격 이상 떨어지고, 양 끝을 `elementFromPoint`로 찍어 그 링크가 맞는지(덮이지 않음), 1024px 이상은 한 줄이고 액션과의 거리가 정확히 간격(모자란 만큼만 비켜남), 브랜드·액션이 헤더 상자 안. 같은 넓은 액션에 링크 둘이면 여전히 가운데(±0.5px). 수정 전 여섯 개가 빨강(1440px에서 −28px), 수정 뒤 `verify:site-kit:browser` 68개 전부 초록(D-035의 앵커 테스트 포함).

**반려한 대안.**
- **`auto 1fr auto` + 가운데 칸 안에서 가운데** — 내비가 페이지가 아니라 브랜드와 액션 사이의 가운데에 선다. 지금 정확히 가운데인 모든 제품의 모습이 바뀐다.
- **제품이 고칠 일로 두기**(액션 폭을 줄이거나 라벨을 줄임) — 액션 폭은 `actions` 슬롯을 쓰는 제품이 정당하게 고른 것이고, 킷은 그 폭을 알 수 없다. 킷의 레이아웃이 내용을 덮어 칠하지 않을 책임이 있다.
- **접히는 기준(720px)을 올리기** — 문제의 폭은 1440px까지 올라간다. 데스크톱을 햄버거로 만드는 것은 해법이 아니다.

**트레이드오프.** 긴 로케일에서는 내비가 정확히 가운데가 아니다(VisionLinq 독일어 1440px에서 38px). 720px 바로 위처럼 아주 좁은 폭에서는 덮는 대신 내비가 두 줄이 되어 헤더가 64px보다 높아질 수 있다 — 덮이는 것보다는 낫지만 한 줄도 아니다. 양옆 내용이 헤더 폭 자체보다 크면 이제 그리드가 헤더 밖으로 넘친다(전에는 내비 위로 겹쳤다).

**재검토 시점.** 접히는 기준을 제품이 정하게 할 요구가 생길 때(액션이 넓은 제품이 720–1000px 구간에서 두 줄 내비를 피하고 싶을 때), 또는 헤더에 네 번째 영역이 생길 때.

---

## D-035 — 링크가 닿는 모든 `id`는 붙는 헤더 아래에 멈춘다: 루트 `scroll-padding`이 아니라 대상의 명시도 0 `scroll-margin` (2026-10-06)

**결정.** `styles.css`에 `:where(.site-header ~ [id], .site-header ~ * [id]) { scroll-margin-block-start: calc(var(--site-header-block-size, 64px) + 1px + var(--dds-space-16)) }`. 킷 헤더 뒤(`MarketingShell`의 `<main>`·바닥글과 그 안)의 `id` 요소는 링크로 이동하면 헤더(64px) + 테두리(1px) + 16px, 즉 뷰포트 위에서 81px에 멈춘다. 섹션·히어로의 기존 8px 간격(`site-sections.css`)은 그대로다.

**계기.** 2026-10-06 프로덕션: 동의 바의 "자세히 보기"(`/ko/privacy#analytics`)로 들어가면 제목이 붙는 헤더(65px) 밑에 깔렸다 — TraceLinq 0px, AskLinq 48px. 섹션에만 간격이 있었고 일반 제목에는 없었다. BookLinq는 자기 `app.css`에 `[id]` `scroll-margin`을 따로 두고 있었다 — 같은 고침이 제품마다 하나씩 생기는 모양.

**근거.**
- **루트 `scroll-padding`을 반려한 이유.** `scroll-padding`은 대상의 `scroll-margin`과 더해진다. `html`에 헤더 높이만큼 주면 이미 `scroll-margin`이 있는 섹션이 72px → 153px로 밀린다. 섹션 쪽을 `:has()`로 0으로 되돌리는 규칙을 더하면 두 규칙이 서로를 알아야 한다. 또 `html`에 둔 값은 `.site-shell`에 정한 `--site-header-block-size`를 읽지 못한다(README가 허락한 위치).
- **대상의 `scroll-margin`, 형제 결합자, 명시도 0.** `.site-header ~` 는 `MarketingShell` 구조(헤더 다음에 `<main>`·바닥글)만으로 "킷 헤더가 있는 페이지"를 고르므로 `:has()`가 필요 없고, 값을 섹션과 같은 자리(`.site-shell` 아래)에서 읽는다. `:where()`라 섹션 규칙(0,1,0)이 더해지지 않고 이기며, 제품 규칙도 이긴다(D-032와 같은 이유).
- **16px.** 섹션은 자기 안쪽 여백(64px)이 있어 8px로 충분했지만 제목은 여백이 없어 헤더 선에 붙어 보인다.

**측정(Playwright, 실제 `MarketingShell` dist, 360·390·1440px).** 닫힌 헤더 아래 끝은 세 폭 모두 65px. 고치기 전: `#analytics`·`#retention` 제목 위 끝 −0.2 ~ −0.4px(헤더 밑). 고친 뒤: 80.6 ~ 80.8px. 섹션 `#faq`는 전후 모두 71.5px.

**트레이드오프.** 닫힌 헤더 높이 기준이다. 데스크톱에서 메뉴가 줄바꿈되어 헤더가 두 줄이 되는 제품은 그 폭에서 `--site-header-block-size`를 올려야 한다(킷은 실제 헤더 높이를 재지 않는다 — 하이드레이션 전, 첫 스크롤에 이미 맞아야 하므로 CSS만). `MarketingShell` 없이 헤더와 본문을 형제가 아닌 구조로 짠 제품에는 적용되지 않는다.

**재검토 시점.** 헤더가 여러 줄이 되는 제품이 생길 때, `MarketingShell`의 헤더·`<main>` 구조가 바뀔 때.

---

## D-034 — 분석은 옵트인: 허용 전에는 구글에 닿는 것이 없고, 동의는 site-kit이 한 벌로 싣는다 (2026-10-05)

**결정.** 소유자 결정(2026-10-05): 가족 사이트의 분석은 옵트인이다. 방문자가 현재 정책 버전에 대해 분석을 허용하기 전에는 Tag Manager 로더·gtag·GA 쿠키 어느 것도 돌지 않고, 동의하지 않아도 서비스는 그대로 동작한다. `@devslab/site-kit`이 그 동의를 한 벌로 싣는다.

- 코어(프레임워크 중립, 의존성 0, `src/core/consent.mjs`): `createConsentManager`(쿠키 읽기·쓰기, Consent Mode, 허용 시 Tag Manager 동적 로드, 철회), `readConsentCookie`·`consentCookieGrantsAnalytics`(서버·브라우저 공통), `consentHeadScript`, `postConsentRecord`·`parseConsentRecord`·`isSameOriginRequest`(기록), 기본 문구 `CONSENT_MESSAGES_KO`·`CONSENT_MESSAGES_EN`.
- Solid: `ConsentBanner`(아래 바 + 설정 대화상자), `ConsentSettingsButton`, `SiteFooter`의 `consentSettings`(바닥글 "쿠키 설정").
- TanStack 어댑터: `toTanStackHead(metadata, { consent: { policyVersion, gtm, cookie } })`와 `consentHeadEntry`. 요청 쿠키가 현재 버전의 허용일 때만 로더를 싣고, 아니면 Consent Mode 기본값(전부 denied)만 싣는다.
- 기존 `gtm` 옵션·`gtmHeadEntry`(D-031)는 호환으로 남긴다. 묻지 않고 로드하므로 가족 제품은 `consent`로 옮긴다(README). 둘을 같이 주면 `TypeError`.

**약속(코드와 테스트가 고정).**
- 항목은 둘. *필수*는 정보로만 보여 주고 조작 요소가 없다(설정 대화상자에서 체크박스가 아니라 배지). *분석*은 기본 꺼짐, 미리 체크하지 않음. 광고 항목이 없으므로 `ad_storage`·`ad_user_data`·`ad_personalization`은 늘 denied.
- 쿠키 `site_consent=v=<정책>&a=<0|1>&t=<유닉스 초>&id=<16진 32자>`: 퍼스트파티, `Path=/`, `SameSite=Lax`, `Secure`, 12개월, `HttpOnly` 아님. 파서는 이 네 키만 받는다. `t`가 12개월보다 오래됐거나 미래면 결정이 없는 것으로 본다.
- 정책 버전이 다르면 다시 묻고, 답하기 전에는 아무것도 로드하지 않는다. 익명 id는 이어진다.
- 허용: `consent update {analytics_storage: granted}` 뒤에 Tag Manager를 한 번, 페이지의 nonce(`csp-nonce` meta, 없으면 첫 `[nonce]` 요소의 `.nonce` 속성)로 로드한다.
- 철회: `denied`로 업데이트, `ga-disable-<측정 ID>`, 호스트와 모든 상위 도메인에서 `_ga`·`_ga_*`·`_gid`·`_gat*` 삭제. `gtm`을 주는 매니저는 `measurementIds`가 필수다(비면 `RangeError`). 이미 초기화된 GA4 태그는 자체 리스너(히스토리 페이지뷰·스크롤·외부 링크 클릭)로 `dataLayer` 게이트를 거치지 않고 새로고침 전까지 쿠키 없는 핑을 보내므로, 그것을 멈추는 유일한 스위치인 `ga-disable-<id>`를 빠뜨릴 수 없게 했다.
- 캐시: head가 요청 쿠키로 달라지므로 `consent`를 쓰는 응답은 모두 `CONSENT_RESPONSE_HEADERS`(`Cache-Control: private, no-store`, `Vary: Cookie`)를 보낸다. 공유 캐시가 허용한 방문자의 HTML(로더 포함)을 저장해 동의하지 않은 방문자에게 주면 허용 전에 구글에 닿는다. 캐시되어야 하는 라우트는 거부 쪽 head만 렌더하고 하이드레이션 뒤에 매니저가 로드한다(정적 내보내기와 같은 길).
- `dataLayer` 게이트: 분석이 허용되지 않은 동안 페이지의 `dataLayer.push`는 동의 명령만 통과시키고 나머지는 버린다. 동의 전에 쌓인 이벤트가 나중에 로드되는 Tag Manager로 흘러가지 않고, 철회 뒤의 이벤트는 이미 로드된 Tag Manager에 닿지 않는다.
- 닫기(✕·Esc)는 결정이 아니다. 쿠키를 쓰지 않고, 다음 방문에 다시 묻는다.
- 바의 세 선택(모두 허용·거부·설정)과 대화상자의 세 버튼은 같은 tone(secondary), 같은 트랙 폭이다. 브라우저 테스트가 폭·높이·색·굵기가 같음을 잰다.
- 배너는 서버에서도 하이드레이션 중에도 렌더하지 않고 마운트 뒤에 나온다. 자바스크립트가 없으면 바도 분석도 없다.
- 기록: 결정마다 `{policyVersion, analytics, action, anonymousId, decidedAt, source, path}`를 제품 백엔드로 POST(같은 출처 경로만 허용). action은 `grant`(이 버전에서 허용됨)·`deny`(첫 결정이 거부)·`withdraw`(허용 → 거부)·`update`(같은 선택 재저장). 네트워크·429·5xx 실패는 `localStorage`에 남겼다가 다음 `start()`에서 다시 보낸다. 서버의 `parseConsentRecord`는 일곱 키 정확히, `analytics`와 맞는 action, 쿼리 없는 경로, 31일 이내 `decidedAt`만 받는다. 참고 테이블(추가 전용)과 "유효 기간 + 3년" 정리 SQL은 README에 있다. 주체(로그인 사용자 id·로그인 id 사본)·IP·UA는 서버가 붙인다.

**계기.** GTM을 가족 네 사이트와 devslab.kr에 실은 날(D-031, devslab.kr #83–#88) 소유자가 동의 팝업과 동의 기록을 요구했다. 네 제품이 각자 만들면 네 가지 쿠키 형식, 네 가지 "필수" 표현, 네 가지 철회 동작이 생긴다 — 파비콘(D-026)과 같은 모양이고, 여기서는 잘못 만든 쪽이 법적 문제가 된다.

**근거.**
- **기본값만이 아니라 로더 자체를 막는다.** Consent Mode의 "고급" 방식(Tag Manager는 늘 로드하고 denied 상태에서 쿠키 없는 핑을 보냄)은 동의 전에 `gtm.js` 요청과 핑이 구글로 간다 — 옵트인 계약 위반. 그래서 기본값(전부 denied)은 이중 장치일 뿐이고, 주 장치는 "허용 전에는 로더를 그리지도 넣지도 않는다"이다. 테스트가 거부 쪽 head 문자열에 구글 호스트가 없음을, 브라우저에서 구글 요청이 0건임을 잰다.
- **로더는 서버가 쿠키를 보고 고르고, 브라우저가 허용 순간에 넣는다.** 서버 렌더는 요청 쿠키로, 하이드레이션은 `document.cookie`로 같은 스크립트를 낸다(`createIsomorphicFn`). 허용 순간에는 매니저가 같은 페이지에서 새로고침 없이 `gtm.js`를 넣는다. 둘 다 `gtm.js`가 이미 있으면 건너뛰어 한 번만 로드된다.
- **nonce.** 동적으로 넣는 `gtm.js`는 nonce CSP(가족 제품 전부)에서 nonce가 있어야 돈다. 헤더 CSP 아래에서 브라우저는 `getAttribute('nonce')`를 숨기지만 `.nonce` 속성은 남는다(D-031). 브라우저 테스트가 `script-src 'nonce-…'`만 있는 CSP 아래에서 `gtm.js`가 실행됨을 확인한다.
- **배너는 마운트 뒤에.** 서버 렌더면 제품마다 쿠키를 넘기는 방식에 배너가 묶이고, 하이드레이션 키 위험(D-027/D-028)을 새로 진다. 비용은 바가 한 프레임 늦게 뜨는 것뿐이다. 개발 빌드 하이드레이션 테스트가 바닥글 버튼이 서버 것 그대로 채택되고 잃은 키가 0임을 고정한다.
- **같은 무게.** 개인정보 보호법의 선택 동의는 따로 받고, 미리 체크하지 않고, 서비스와 묶지 않는다. 허용만 강조색인 바는 그 취지에 어긋난다.

**반려한 대안.**
- **기존 `gtm` 옵션을 동의 게이트로 바꿈** — 0.x minor에서 소비자 네 곳의 동작이 조용히 바뀐다. 명시적 `consent` 옵션 + 둘 다 주면 에러로 간다.
- **localStorage에 동의 저장** — 서버가 읽지 못해 로더를 서버에서 걸러낼 수 없다.
- **철회 시 페이지 새로고침** — 확실하지만 작성 중인 입력을 잃는다. 대신 게이트 + `ga-disable` + 콘솔의 추가 동의 설정.
- **기록 엔드포인트를 킷이 소유** — 제품마다 백엔드(D1·Supabase·Spring)가 다르다. 킷은 보내기·검증·참고 스키마까지.
- **제3자 동의 관리 플랫폼(CMP)** — 처리자와 스크립트가 하나 더 늘고, 항목이 둘뿐인 사이트에 과하다.

**트레이드오프.**
- 동의 전 이벤트는 버려진다(재생 없음). 허용한 페이지의 통계는 `gtm.js`가 로드된 뒤부터다.
- 철회 뒤에도 Tag Manager는 그 페이지의 메모리에 남는다. 게이트가 `dataLayer`를 막지만 Tag Manager 내부 리스너까지 막는다고 장담하지 않는다 — 그래서 GA4 태그마다 "태그 실행에 추가 동의 필요: `analytics_storage`" 콘솔 설정이 필요하다(소유자 작업, README).
- 저장소가 막히고 POST가 계속 실패하면 쿠키에는 결정이 있는데 기록이 없을 수 있다.
- 상위 도메인(`.devslab.kr`)의 GA 쿠키를 지우면 같은 쿠키를 쓰는 형제 하위 도메인의 GA 식별자도 지워진다.
- 정적 내보내기 사이트(devslab.kr)는 빌드 때 쿠키를 모르므로 허용한 방문자도 하이드레이션 뒤에야 로드된다.

**재검토 시점.** 광고 항목이 생길 때, 로그인 제품이 이 킷을 쓸 때(기록 주체가 사용자), 구글이 Consent Mode 요구를 바꿀 때, 동의율 데이터가 쌓여 바 문구·위치를 다시 볼 때.

**추가(2026-10-06) — 첫 제품 적용(BookLinq)에서 나온 결함 둘.**
- **루트가 선언한 export가 실행 시 없었다.** `index.d.mts`는 `consent.mjs`를 통째로(`export *`) 다시 내보내는데 `index.mjs`는 손으로 쓴 목록이었고, 그 목록에 10개가 빠졌다(`CONSENT_RECORD_MAX_BYTES`·`CONSENT_MAX_AGE_SECONDS`·`CONSENT_POLICY_VERSION_PATTERN`·`CONSENT_ANONYMOUS_ID_PATTERN`·`CONSENT_ACTIONS`·`GA_COOKIE_PATTERN`·`parseConsentCookie`·`formatConsentCookie`·`serializeConsentCookie`·`normalizeConsentPath`). 타입 검사는 통과하고 값은 `undefined` — README의 `content-length > CONSENT_RECORD_MAX_BYTES`는 늘 거짓이라 크기 검사가 한 번도 걸리지 않았다. 고침: `index.mjs`를 `index.d.mts`와 같은 문장(모듈마다 `export *`)으로. 다른 일곱 모듈은 목록이 이미 전부였으므로 실행 결과는 같다. 재발 방지: `verify-site-kit-release.mjs`가 tarball을 새 소비자에 설치하고, 진입점마다 tsc가 읽은 선언(`keyof typeof ns` — 소비자가 import할 수 있는 값 export 그대로)과 그 진입점이 가리키는 파일마다의 실제 export(`./solid`는 브라우저 빌드와 서버 빌드를 각각, 해당 조건으로 자식 프로세스에서 import)를 양방향으로 비교한다. 수정 전 코드에서 정확히 이 10개를 이름으로 대며 실패한다. 소스 단계 테스트도 `consent.mjs`의 모든 export가 루트에 같은 값으로 있는지, 두 배럴의 문장이 같은지 본다 — 고른 몇 개만 확인하던 것이 이 구멍이었다.
- **390px 세 칸에서 라벨이 단어 중간에서 끊겼다.** 제품 라벨(독일어 "Einstellungen", 스페인어 "Configuración", 포르투갈어 "Configurações", 타밀어 "நிராகரிக்கவும்", 텔루구어 "తిరస్కరించండి")이 킷 기본 문구보다 길다. 원인은 둘: dds.css 버튼의 `overflow-wrap: anywhere`(버튼 라벨이 어디서든 끊김), 그리고 휴대폰 폭의 세 칸(라벨 폭 약 80px). 고침:
  - 동의 버튼만 `overflow-wrap: normal; word-break: normal`, `:lang(ko)`는 `word-break: keep-all` — 줄은 공백에서만 바뀐다. 페이지 뿌리 규칙(D-030)과 상관없이 버튼이 스스로 정한다. keep-all은 한국어만(일본어·중국어는 글자 사이가 줄바꿈 자리, D-030과 같은 이유). dds.css의 버튼 규칙은 그대로 둔다 — 모든 제품의 모든 버튼에 걸린다.
  - 배치는 바 자신의 너비(컨테이너 쿼리 `site-consent`)로 세 단계: 60rem 초과는 한 줄(문구·선택·✕, 선택 트랙은 `fit-content(50%)`), 60rem 이하는 문구 아래 세 칸 한 줄, 36rem 이하는 세 선택을 세로로 쌓는다 — 전체 너비, `grid-auto-rows: 1fr`로 줄이 다른 라벨도 같은 높이. 설정 대화상자는 자기 내용 너비(`site-consent-dialog`, 패딩 제외) 32rem 이하에서 쌓는다. 340px 미디어 쿼리는 없앴다.
  - 한 줄 경계 720px → 60rem: 한 줄 바의 선택 트랙이 `auto`라 긴 라벨의 max-content를 다 가져갔고, 768px 타밀어에서 문구 칸이 약 80px로 눌려 버튼과 겹쳤다(수정 전 CSS의 브라우저 측정·스크린샷).
- **근거.** 임계값은 넉넉하게: 36rem에서 세 칸 라벨 폭 142px, 대화상자 32rem에서 131px — 실측 최장 단어(타밀어 111px, Windows Chromium)보다 크다. 라벨을 재서 고르는 JS는 마운트 뒤 한 번 더 배치하고 테스트 표면이 는다; 요청도 임계값이었다. 컨테이너인 이유: 바는 지금 뷰포트 전체 폭이라 미디어 쿼리와 같지만, 대화상자는 뷰포트보다 좁고(36rem 상한) 문제는 그 안의 칸 폭이다. `overflow-wrap: normal`이면 칸보다 긴 단어는 끊기는 대신 넘친다 — 그래서 브라우저 테스트가 넘침을 같이 잰다.
- **검증.** `tests/browser/site-kit-consent.spec.ts`: 여섯 언어(위 다섯 + 일부러 쌓여도 줄이 바뀌는 긴 한국어) × 320·360·390px에서 단어 중간 줄바꿈 0(`Intl.Segmenter` 단어마다 Range의 줄 수), 같은 크기·같은 칠, 세로로 쌓임, 가로 넘침 0 — 바와 대화상자 모두. 600·768·1024·1280px에서는 한 줄에 셋, 문구 18rem 이상, 문구와 겹치지 않음. 수정 전 CSS에서 15개 실패("Einstellungen" 등 단어 분리, 문구 0px), 한국어 `keep-all` 줄을 빼면 3개 실패("허용합니다" 분리).
- **트레이드오프.** 킷 기본 라벨(모두 허용·거부·설정)도 576px 이하에서 쌓인다(전에는 340px 이하) — 휴대폰에서 바가 약 96px 높아진다. 721–960px 화면(세로 태블릿)은 한 줄 대신 두 줄 바다.
- **재검토.** 36rem 세 칸에서도 넘치는 라벨이 나오면 — 그 문자열을 브라우저 테스트에 넣고 임계값을 올리거나 라벨 측정으로 간다.
- **바 문구는 짧게, 고지는 제품의 방침에(소유자 결정 2026-10-06).** 소유자: 바의 본문이 "너무 적나라"하다. 최종 결정:
  - 바: 한국어 "이용 통계 수집 동의 (선택)" / "서비스를 더 낫게 만들기 위해 이용 통계를 수집합니다. 동의는 선택이며, 동의하지 않아도 모든 기능을 쓸 수 있습니다." + "자세히 보기", 영어 "Analytics (optional)" / "We collect usage statistics to improve the service. It's optional, and everything works without it." + "Learn more". 세 버튼은 그대로.
  - "자세히 보기"는 제품의 개인정보처리방침에서 이용 통계·국외 이전을 다루는 절로 가는 **링크**(본문 안의 평범한 링크 — 세 버튼과 무게를 다투지 않는다)다. 대화상자를 열거나 바 안에서 펼치지 않는다. 주소는 제품이 주는 필수 prop `learnMoreHref`이고, `#fragment`가 없으면 배너가 `RangeError`를 던진다 — `measurementIds`와 같은 이유로, 방침 첫머리에 조용히 떨어지는 링크보다 렌더(서버 포함)에서 크게 실패하는 쪽을 택했다.
  - 설정 대화상자는 최소한: 필수(항상 사용, 한 줄), 분석(꺼진 스위치, 한 줄), 방침 링크(`privacyHref`), 같은 무게의 버튼 둘 — 취소(✕·Esc처럼 저장 없이 닫기)·선택 저장. 위 **약속**의 "대화상자의 세 버튼"은 이제 두 버튼이다. 모두 허용·거부는 바에 남고, 대화상자에서는 스위치 + 저장으로 같은 결정을 한다.
  - 킷 기본 문구에서 Google LLC·미국·14개월 등 고지 문장을 뺐다(테스트가 그런 말이 없음을 고정). 고지는 제품의 방침 절이 한다 — 제품마다 받는 곳·보관 기간이 다를 수 있고, 기본 문구가 그것을 말하면 제품의 방침이 말하지 않아도 그럴듯하게 보인다. 대화상자의 안내 한 줄은 철회 경로(바닥글의 쿠키 설정)만 남긴다.
  - 제품 할 일(체인지셋): `learnMoreHref` 넘기기, 그 절에 전체 고지(Google Analytics 4, Google LLC, 미국 이전, 보관 기간, 광고 미사용, 철회 방법)가 있는지 확인, 다른 로케일을 같은 톤으로 맞추고 `learnMore`·`cancel` 키 추가.
  - 트레이드오프: 바에서 바로 읽히던 받는 곳·국가·기간이 한 번의 이동 뒤로 간다. 동의 시점의 고지가 충분한지는 링크된 절의 내용에 달렸다 — 킷이 아니라 제품의 방침이 그 책임을 진다.

---

## D-033 — 가족 서체 파일은 site-kit이 한 번 싣고, face 이름은 토큰 이름 그대로 (2026-10-05)

**결정.** `@devslab/site-kit`이 가족 서체의 woff2와 `@font-face`를 싣는다(소유자 결정 "공용 글꼴 패키지로 통일").

- `fonts.css`(새 진입점 `@devslab/site-kit/fonts.css`) + `fonts/{geist,geist-mono,pretendard}/*.woff2` + 디렉터리마다 `LICENSE.txt`(SIL OFL 1.1) + `fonts/manifest.json`(원본 패키지·버전·tarball integrity·파일별 크기·sha256·unicode-range). `exports`에 `./fonts.css`와 `./fonts/*`.
- **face 이름 = 토큰 이름.** `"Geist"`·`"Geist Mono"`·`"Pretendard"`. 토큰(`--dds-font-family-sans` = `Geist, Pretendard, …`, `-mono` = `'Geist Mono', …`)은 바꾸지 않는다. 스타일시트를 불러오면 D-032의 뿌리 규칙과 토큰을 쓰는 모든 곳이 이름을 바꾸지 않고 이 파일로 이어진다.
- 파일: Geist·Geist Mono는 `@fontsource-variable/geist{,-mono}@5.3.0`의 문자권별 normal 서브셋(5개·6개, 가변 100–900), Pretendard는 `pretendard@1.3.9`의 **저작자 동적 서브셋** 92개(가변 45–920). 모두 `unicode-range`, `font-display: swap`, `format("woff2")`, url은 `fonts.css` 기준 상대 경로.
- `fonts.css`는 매니페스트에서 생성한다(`scripts/build-fonts.mjs`). `--check`(site-kit `check`와 소스 단계 계약 테스트)는 의존성 없이 파일·라이선스·스타일시트가 매니페스트와 일치하는지, 매니페스트 밖 파일이 없는지 본다. `--vendor`는 버전을 올릴 때 npm 레지스트리에서 원본 tarball을 받아 sha512 integrity를 확인하고 다시 쓴다.
- 미리 받기는 옵트인: 코어 `fontPreloadLinks(href)`·`FAMILY_FONT_PRELOAD_FILE`, `toTanStackHead(metadata, { fontPreload })`. href는 제품 번들러가 준 같은 도메인 경로(`?url` import)이고 `crossorigin="anonymous"`를 붙인다.

**계기.** 네 제품이 같은 서체를 네 가지로 다루고 있었다. BookLinq는 스크립트로 `public/fonts/`에 복사(그중 Pretendard는 2 MB 단일 파일), TraceLinq는 빌드 스크립트 복사 + 자체 `@font-face`(Pretendard 역시 2 MB 단일 파일), VisionLinq는 `@fontsource-variable/geist` 스타일시트를 링크하고 Pretendard는 기기에 맡김, AskLinq는 글꼴 파일이 없다. 그리고 셋 다 `"Geist Variable"`·`"Pretendard Variable"`로 등록해 토큰의 `Geist`·`Pretendard`와 이름이 달랐다 — 자체 호스팅 face가 토큰 스택에 잡히지 않는다. D-032가 재검토 조건으로 적은 바로 그 상황이다.

**근거.**
- **이름을 토큰에 맞추고 토큰은 그대로.** 토큰 값을 `"Geist Variable", …`로 바꾸면 소비자 사본(D-009, `check-consumers`)이 모두 낡고, 그 이름은 원본 패키지가 자기 사본에 붙인 이름일 뿐 서체의 이름이 아니다. 반대로 face를 토큰 이름으로 등록하면 토큰을 쓰는 모든 곳이 바뀌지 않고, 제품이 옮겨 올 때 할 일은 자기 리터럴 스택의 이름 셋을 바꾸는 것(또는 지우는 것)뿐이다. 브라우저 테스트가 실제 Chromium에서 토큰 스택으로 세 패밀리가 `loaded` 됨을 고정하고, face 이름을 `"Geist Variable"`로 바꾸는 뮤테이션은 실패한다.
- **site-kit에.** 이미 제3자 자산을 라이선스와 함께 싣고 생성·`--check`하는 패키지다(국기, D-017/D-020). 네 제품이 모두 의존하고, D-032가 페이지 뿌리 서체를 site-kit에 두었다. 새 패키지는 npm Trusted Publisher를 패키지마다 소유자가 등록해야 한다(0.12.2 발행 사고).
- **Pretendard는 저작자의 동적 서브셋.** OFL의 예약 글꼴 이름(Reserved Font Name "Pretendard") 때문에 우리가 잘라 낸 서브셋은 Pretendard라는 이름을 쓸 수 없다. 저작자가 배포한 서브셋을 수정 없이 재배포하면 쓸 수 있다. 크기: 단일 `PretendardVariable.woff2` 2,057,688 B 대신, 한국어 랜딩이 실제로 받는 양은 Chromium 실측 getasklinq.app 12개 305 KB, gettracelinq.app/ko 14개 347 KB, getbooklinq.app 16개 424 KB, 이 결정 로그 2만 자 21개 527 KB. 서브셋 범위는 서로 겹치지 않고 한글 음절 11,172자와 호환 자모를 모두 덮는다(테스트).
- **Geist는 문자권별 서브셋.** 전체 가변 파일 69.6 KB 대신 latin 29.4 KB(Mono 71.4 KB 대신 23.1 KB). 베트남어(가족 로케일 vi)·라틴 확장·키릴은 그 글자가 있을 때만 받는다.
- **상대 url + 번들러.** Vite(TanStack Start)는 `@import "@devslab/site-kit/fonts.css"`의 url을 `node_modules`에서 따라가 제품 자기 `/assets/`에 해시 이름으로 낸다 — `font-src 'self'`가 그대로다. 모든 face가 Vite 기본 인라인 한도 4,096 B보다 크다(최소 5,812 B) — 작으면 `data:` URI가 되어 CSP에 막힌다. 테스트가 이 하한을 고정한다. 릴리스 검증이 실제 tarball을 새 소비자에 설치해 Vite로 빌드하고, face 103개가 `dist/assets`에 있고 스타일시트가 그것만 가리키며 `?url` preload가 같은 파일임을 확인한다.

**반려한 대안.**
- **토큰을 `"Geist Variable"`·`"Pretendard Variable"`로** — 위의 소비자 사본 낡음, 그리고 원본 패키지 사정에 토큰을 맞추는 일.
- **두 이름 모두 등록(별칭 `@font-face`)** — 규칙 206개, 옮겨 오지 않은 제품이 옛 이름을 계속 써도 아무 신호가 없다. 옮겨 오는 일은 제품당 이름 셋 바꾸기다.
- **새 패키지 `@devslab/dds-fonts`** — 위의 Trusted Publisher 등록 부담. 모바일 앱 등 site-kit 밖 소비자가 생기면 다시 본다.
- **`styles.css`가 `fonts.css`를 `@import`** — 지금 기기 글꼴만 쓰는 제품(AskLinq: 개인정보처리방침이 "기기에 이미 있는 글꼴"이라고 적음)이 다음 올림에서 요청 없이 3 MB 자산과 내려받기를 얻는다. 옵트인.
- **Pretendard 단일 가변 파일** — 한국어 한 페이지에 2 MB. 형제 둘이 지금 이렇게 한다.
- **의존성(`pretendard`, `@fontsource-variable/*`)으로 두고 url을 그 패키지로** — 소스 단계(의존성 미설치)에서 검사할 수 없고, 제품마다 이 세 패키지의 버전이 따로 놀게 된다. `pretendard` 패키지는 97 MB다.
- **`src: local(...)`** — 기기의 다른 버전 Pretendard가 섞이고 지문 채취 표면이다.

**트레이드오프.**
- site-kit tarball이 약 3 MB 커진다(woff2 3,104,592 B). 옵트인한 제품의 빌드 산출물도 103개 파일 약 3 MB가 늘지만, 방문자는 쓰는 서브셋만 받는다.
- `fonts.css`는 57 KB(gzip 13.6 KB) — Pretendard `unicode-range` 목록이 대부분. 제품 CSS에 합쳐져 렌더를 막는 CSS가 그만큼 는다.
- `font-display: swap`은 descriptor라 제품이 덮을 수 없다. BookLinq가 CLS 때문에 `optional`을 썼던 이력이 있다(BookLinq 5f213c4) — 필요해지면 그 제품은 이 파일을 쓰면서 자기 `@font-face`를 다른 이름으로 둔다.
- 기울임꼴 face는 싣지 않는다(브라우저가 기울여 그림). 가족 제품에 기울임 본문이 생기면 fontsource의 `wght-italic` 서브셋을 더한다.
- 한국어 페이지가 Pretendard를 새로 받게 되는 제품(VisionLinq — 지금은 기기 글꼴)은 첫 방문에 수백 KB가 는다. 대신 기기에 Pretendard가 없는 대부분의 방문자도 같은 글자를 본다.

**재검토 시점.** 원본(Geist·Pretendard)이 새 버전을 낼 때(`--vendor`로 올림), site-kit 밖의 소비자(모바일 앱, 콘솔 전용 앱)가 같은 파일을 원할 때(그때 별도 패키지), 또는 한 제품이라도 `swap` 대신 다른 표시 전략이 필요할 때.

---

## D-032 — 페이지 뿌리의 가족 서체는 site-kit이 명시도 0으로 준다 (2026-10-05)

**결정.** `@devslab/site-kit`의 `styles.css`에 한 줄을 둔다.

```css
:where(html) { font-family: var(--dds-font-family-sans); }
```

`.site-shell`이 아니라 뿌리에, `:where()`로 명시도 0. 제품이 `html`·`:root`·`body`·`:lang()`에 둔 서체 규칙은 소스 순서와 상관없이 이긴다. `tests/browser/site-kit.spec.ts`가 실제 Chromium에서 두 방향을 고정한다 — 제품 규칙이 없으면 `html`·`body`·`.site-shell`·`h1`·`p`의 계산된 서체가 토큰 스택과 같고, 형제 제품이 쓰는 네 모양(`html {}`·`:root {}`·`html:lang(ko) body {}`·`:lang(ko) {}`)을 **킷보다 앞에** 두어도 제품 서체가 이긴다.

**계기.** AskLinq 공개 페이지 전부(`/`·`/privacy`·`/terms`·`/signup`·`/admin` 로그인)가 라틴 글자를 브라우저 기본 세리프로 그리고 있었다 — 헤드리스 Chromium에서 `body`와 `h1`이 `"Times New Roman"`. 한국어 페이지는 Chrome의 한국어 기본 글꼴(맑은 고딕) 덕에 고딕으로 보였을 뿐이다. `dds.css`는 모든 규칙을 `dds-*` 클래스에 한정하고, site-kit의 `.site-shell`은 배경·글자색은 칠하지만 서체는 정하지 않는다. 그래서 클래스 없는 텍스트는 뿌리에서 서체를 받을 곳이 없었고, 킷의 섹션 원시 컴포넌트(`HeroSplit`·`SectionHead`)의 `h1`·`h2`·`p`도 마찬가지였다. 형제 셋은 각자 손으로 막아 두었다(VisionLinq·BookLinq `:root`, TraceLinq `html`, 셋 다 자기 리터럴 스택) — 네 제품 중 하나가 빠뜨린 것이고, 빠뜨리면 아무 신호 없이 세리프가 된다.

**근거.**
- **뿌리에, `.site-shell`이 아니라.** 셸에 직접 선언하면 상속값을 무조건 이긴다. VisionLinq의 `html:lang(ko) body`(한국어는 Pretendard 먼저)와 TraceLinq·VisionLinq가 자체 호스팅하는 `"Geist Variable"`이 토큰의 `Geist`로 바뀌어, 그 이름의 글꼴이 설치되지 않은 기기에서는 시스템 글꼴로 떨어진다. 뮤테이션으로 확인: `.site-shell` 버전은 두 테스트 모두 실패.
- **명시도 0.** 맨 `html {}`은 제품 CSS가 킷 **뒤에** 올 때만 진다. 테스트 픽스처가 제품 CSS를 킷 앞에 두므로 맨 `html {}`은 실패하고 `:where(html)`만 통과한다.
- **D-030과의 관계.** D-030은 뿌리 기본값(한국어 keep-all)을 dds.css에 싣지 않았다 — 다음 올림에서 제품들의 줄바꿈이 요청 없이 바뀌기 때문이다. 이번 규칙은 그 반론에 걸리지 않는다: 형제 셋은 모두 이기는 규칙이 이미 있어 렌더가 바뀌지 않고, 바뀌는 것은 규칙이 없던 제품(세리프였던 제품)뿐이다. 그리고 dds.css가 아니라 페이지 셸을 맡은 site-kit에 둔다 — dds.css는 여전히 클래스 밖을 건드리지 않는다.
- **내려받기 없음.** 토큰 스택은 기기에 설치된 글꼴 이름뿐이다(`Geist, Pretendard, -apple-system, …, 'Malgun Gothic', sans-serif`). `@font-face`는 제품 몫으로 남는다(AskLinq은 개인정보처리방침이 "기기에 이미 있는 글꼴"이라고 적고 CSP가 `font-src 'self'`).

**반려한 대안.**
- **`.site-shell { font-family: … }`** — 위의 형제 회귀.
- **AskLinq에만 한 줄** — 고치는 것은 그 제품뿐이고, 다음 제품과 킷 자신의 섹션 원시 컴포넌트는 여전히 규칙 하나를 기억해야 세리프를 피한다. 네 제품이 네 모양으로 같은 일을 하던 것이 이미 신호다(D-026 파비콘과 같은 모양).
- **`dds.css`(base.css)의 `:where(html)`** — 효과는 같지만 dds.css는 컴포넌트 라이브러리이고 D-030이 뿌리를 건드리지 않는다고 정했다. 페이지 바탕(배경·글자색)을 이미 맡은 site-kit이 서체도 맡는다.

**트레이드오프.**
- site-kit `styles.css`를 콘솔 화면에서도 불러오는 제품은 그 화면도 뿌리 서체를 받는다. 지금 그런 제품은 모두 자기 뿌리 규칙이 있어 바뀌지 않는다.
- 줄 길이가 바뀐다 — 세리프에서 산세리프로 가는 제품은 375px 확인이 필요하다(AskLinq은 소비 PR에서 확인).

**재검토 시점.** 가족이 자체 호스팅 글꼴(`Geist Variable` 등)을 공용으로 싣게 될 때 — 그때 토큰 스택의 이름과 제품들의 리터럴 스택을 하나로 합치고 제품 뿌리 규칙을 걷어낸다. D-030의 keep-all을 site-kit으로 올릴지 볼 때 같이 본다.

---

## D-031 — Google Tag Manager 스니펫은 site-kit이 한 번 쓰고, nonce는 라우터가 찍는다 (2026-10-05)

**결정.** `@devslab/site-kit`에 Tag Manager 도구를 둔다.

- 코어(프레임워크 중립): `gtmHeadScript(id)`(head 로더 본문 — `<script>` 태그·nonce 없음), `gtmNoscriptIframe(id)`(`<noscript>` 안의 iframe HTML), `GTM_CSP_SOURCES`(지시어별 CSP 출처), `GTM_CONTAINER_ID_PATTERN`(`/^GTM-[A-Z0-9]+$/`).
- TanStack 어댑터: `toTanStackHead(metadata, { gtm })`가 로더를 `scripts[0]`으로 더하고(생략하면 `scripts` 키 자체가 없음), `gtmHeadEntry(id)`는 head를 직접 만드는 라우트를 위한 같은 항목.
- 로더는 구글 "Use Tag Manager with a Content Security Policy"(https://developers.google.com/tag-platform/security/guides/csp)의 **nonce 대응 스니펫**을 바이트 그대로 쓴다. 테스트가 가이드의 원문을 고정해 두고 비교한다.
- ID는 스크립트 문자열에 들어가기 전에 패턴으로 검사하고, 맞지 않으면 `RangeError`. `""`도 거부 — "Tag Manager 없음"은 `undefined`.
- 항목에는 nonce를 넣지 않는다. 라우터의 `HeadContent`가 항목 속성을 펼친 **뒤에** `router.options.ssr.nonce`를 찍으므로, 넣어도 덮인다.
- body의 noscript는 컴포넌트로 내지 않는다. 셸(`MarketingShell` 등)은 `<body>` 안을 그릴 뿐 `<body>`를 소유하지 않으므로, 제품 루트 문서가 `<noscript innerHTML={gtmNoscriptIframe(id)} />`를 `<body>` 첫 자식으로 렌더한다(README에 패턴).

**계기.** 가족 네 사이트(AskLinq·BookLinq·VisionLinq·TraceLinq, 모두 TanStack Start + Solid + nonce CSP)가 공개 마케팅·법적 페이지에 각자 컨테이너 ID로 Tag Manager를 실어야 한다. 콘솔·대시보드·채팅 위젯은 제외이고 어느 라우트인지는 제품이 정한다. 파비콘 링크가 네 가지로 갈라졌던 것(D-026)과 같은 일이 생기기 전에, head를 만드는 자리에 한 번 둔다.

**근거.**
- **nonce 대응 변형.** 표준 스니펫에 문장 하나(`var n=d.querySelector('[nonce]'); n&&j.setAttribute('nonce',n.nonce||n.getAttribute('nonce'))`)를 더해 페이지의 nonce를 `gtm.js` 요소에 옮긴다. 구글 가이드: Tag Manager는 그 nonce를 자기가 추가하는 스크립트에 넘긴다. 네 제품 모두 nonce CSP라 이 변형이 맞고, nonce 없는 페이지에서는 `[nonce]` 요소가 없어 아무 일도 안 한다. 브라우저는 헤더 CSP 아래에서 `getAttribute('nonce')`를 `""`로 숨기지만 `n.nonce`가 원래 값을 준다 — Chromium에서 직접 확인했고, jsdom 테스트가 로더를 실행해 `gtm.js` 요소에 nonce가 옮겨지는 것을 고정한다.
- **nonce는 라우터 한 곳에서.** 실제 라우터로 서버 렌더하는 테스트(`tanstack-head.ssr.test.tsx`)가 `ssr.nonce`가 있으면 로더가 그 nonce로, 없으면 nonce 없이 렌더됨을 고정한다. 따라서 제품의 요구 사항은 이미 있는 것(asklinq#427 — 라우터 생성 시 `ssr.nonce`)과 같다.
- **클라이언트 `ssr.nonce`는 `""`.** 라우터의 `Script`는 하이드레이션 때 같은 본문·type·nonce 속성을 가진 인라인 스크립트를 찾고, 없으면 사본을 붙인다. 서버가 렌더한 로더는 nonce 숨김 때문에 `nonce=""`로 읽히므로, 클라이언트 `ssr.nonce`가 `""`(AskLinq 방식)여야 원본을 찾는다. 다른 값이면 사본이 붙고 CSP가 막아 페이지마다 위반이 기록된다(두 번 로드되지는 않음 — Chromium 확인).
- **CSP 출처는 구글 목록 그대로.** Tag Manager 컨테이너 + "Ads 기능 없는 Google Analytics" + noscript iframe용 `frame-src`. `connect-src`의 `https://*.google.com`은 구글이 적은 항목이고 `www.google.com`과 GA4의 `*.analytics.google.com`도 덮는다(CSP 와일드카드는 하위 도메인 깊이와 무관). 구글은 `script-src-elem`으로 적지만 가족 제품은 `script-src`에 nonce를 두므로 키는 `script-src`(`-elem`이 없으면 `script-src`로 넘어감).
- **noscript 패턴도 검증.** 컴포넌트를 내지 않으니, README가 권하는 JSX 자체를 Solid의 실제 컴파일러(babel-preset-solid, ssr/dom 모두 hydratable)로 컴파일해 개발 빌드로 하이드레이션하는 테스트(`tests/site-kit-gtm-noscript-hydration.test.mjs`, `verify:site-kit:ui`)를 둔다 — 불일치 0, 잃은 키 0, 뒤따르는 요소는 서버 것을 그대로 채택, 스크립트가 켜져 있으면 iframe 없이 텍스트.

**반려한 대안.**
- **표준(비 nonce) 스니펫** — 요청서의 원안. `gtm.js` 자체는 `script-src` 호스트 허용으로 어차피 로드되지만, `gtm.js` 요소에 nonce가 없으니 Tag Manager가 자기가 추가하는 스크립트에 넘길 nonce도 없다. 구글이 CSP 페이지용으로 따로 게시한 변형이 있으니 그쪽을 쓴다.
- **항목이 nonce를 받음(`gtmHeadEntry(id, nonce)`)** — 라우터가 덮어쓰므로 죽은 인자이고, 제품이 라우터와 다른 nonce를 넘길 여지만 만든다.
- **`GtmNoscript` Solid 컴포넌트** — 한 줄짜리를 감쌀 뿐이고, 셸이 `<body>`를 소유하지 않아 "body 첫 자식"을 보장할 수 없다. 공개 API를 늘리는 대신 패턴을 문서화하고 그 패턴을 테스트로 고정한다.
- **CSP 헤더 문자열을 만드는 헬퍼** — 네 제품의 CSP 조립 방식이 달라(문자열·객체·미들웨어) 출처 목록이 공통분모다.
- **미리보기 모드·맞춤 JS 변수·Ads 출처 포함** — 미리보기는 `tagmanager.google.com`·`gstatic`·Google Fonts까지 열고, 맞춤 JS 변수는 `'unsafe-eval'`을 요구하며, Ads는 doubleclick·googlesyndication 등을 연다. 필요한 컨테이너만 같은 가이드에서 더한다.

**트레이드오프.**
- 로더는 head 끝(라우터가 meta·link·style 다음에 head 스크립트를 렌더)에 온다. 구글은 "가능한 한 head 위쪽"을 권하지만 `async`라 파싱을 막지 않는다.
- 로더가 없는 라우트에서 클라이언트 내비게이션으로 로더가 있는 라우트에 들어오면 Tag Manager가 로드되지 않는다(라우터가 붙이는 사본은 CSP에 막힘). 전체 페이지 로드에서만 확실하다. 반대로 로더 있는 페이지에서 떠나는 내비게이션은 Tag Manager를 유지하므로 페이지뷰는 History Change 트리거로 잡는다.
- 빈 문자열 ID도 던진다 — 환경 변수가 비면 공개 페이지 렌더가 실패한다. 조용히 빠지는 것보다 낫다고 판단했다(제품은 `undefined`로 끈다).

**재검토 시점.** 구글이 컨테이너 스니펫이나 CSP 가이드를 바꿀 때(테스트의 원문 고정이 그 신호를 드러냄), 가족 사이트가 `<body>`를 소유하는 공용 문서 셸을 갖게 될 때(그때 noscript를 셸 옵션으로), 또는 Ads·미리보기를 쓰는 제품이 둘 이상이 될 때(그때 출처 목록에 단계 추가).

---

## D-030 — 한국어 줄바꿈은 dds.css가 아니라 각 페이지의 언어 뿌리에서: 쇼케이스 3페이지부터 (2026-09-25)

**결정.** 한국어를 음절이 아니라 어절에서 끊는 두 줄을 쇼케이스 세 페이지(`preview/index.html`·`components.html`·`icons.html`)의 인라인 `<style>`에 둔다.

```css
:where([lang|="ko"]) { word-break: keep-all; overflow-wrap: break-word; }
:where([lang]:not([lang|="ko"])) { word-break: normal; overflow-wrap: normal; }
```

`dds.css`에는 싣지 않는다 — D-029가 한국어 키커 자간을 각 제품 뿌리에 맡긴 것과 같은 판단이다. 스펙 3.2절에 소비자가 둘 규칙과 이유를 적고, `tests/foundation-contracts.test.mjs`가 세 페이지의 규칙·요소별 `word-break` 없음·`dds-css/src`에 `keep-all` 없음을 함께 고정한다.

**계기.** devslab.kr가 자기 페이지에 같은 규칙을 넣은 뒤(jlc488/devlab.kr#73) 남은 정적 하위 사이트를 Edge에서 글자 단위로 쟀더니, `devslab.kr/dds/`(이 쇼케이스의 사본)가 여전히 한글 음절 사이에서 줄을 바꿨다 — 375px/1440px에서 index 22/5곳, components 3/1곳, icons 3/0곳("브랜드 면 위 텍 / 스트는", "미달합 / 니다"). 브라우저 기본 CJK 규칙은 한글 음절 사이 어디서든 끊는다.

**근거.**
- 요소가 아니라 **언어를 선언한 뿌리**에 걸고 상속시킨다. 요소별 keep-all은 표 칸·목록을 놓치고, 요소별 `word-break: normal`이 그것을 되돌린다 — 같은 날 GitLinq 가이드(devslab.kr)가 휴대폰 미디어 쿼리 안에서 그렇게 풀어 375px에서 265곳이 쪼개졌다.
- 전역 keep-all이 아니라 `[lang|="ko"]`: 일본어·중국어는 단어 사이 공백이 없어 keep-all이면 줄바꿈 자리가 사라진다. 다른 언어를 선언한 조각은 두 번째 줄이 기본값으로 되돌린다.
- `overflow-wrap: break-word`이지 `anywhere`가 아니다: anywhere는 라틴 단어의 최소 폭까지 한 글자로 줄여 좁은 flex 칸에서 단어를 쪼갠다(devslab.kr에서 "cya / n"). break-word는 넘칠 때만 끊는다.
- `:where()`로 명시도 0 — 페이지·컴포넌트의 어떤 규칙에도 진다.
- 실측(320–1440px 8개 폭): 세 페이지 모두 음절 사이 줄바꿈 0, 가로 넘침·박스 밖 글자 증가 0. `icons.html` 320px의 가로 넘침(상단 nav 링크가 336px)은 규칙 전에도 같다.

**반려한 대안.**
- **`dds.css`(base.css) 기본값** — 쇼케이스 첫 페이지는 dds.css를 불러오지 않아 그것만으로는 고쳐지지 않고, dds.css를 쓰는 모든 제품(VisionLinq·AskLinq·BookLinq·TraceLinq·FM덴탈)의 한국어 줄바꿈이 다음 DDS 올림에서 요청 없이 바뀐다. keep-all은 한국어 칸의 최소 폭을 어절 길이로 늘리므로 표 칸·칩 폭이 달라질 수 있어 제품마다 375px 확인이 필요하다. D-029가 `html:lang(ko)` 키커 자간을 반려한 것과 같은 이유.

**트레이드오프.**
- 좁은 화면에서 줄 끝 여백이 는다(어절 단위로만 끊으므로). devslab.kr가 받아들인 것과 같은 대가.
- Chromium의 keep-all은 글자·숫자끼리만 붙인다 — 닫는 따옴표·말줄임표·괄호 뒤 조사는 여전히 줄 머리로 갈 수 있다("‘내 변경’ / 으로").
- 두 줄이 세 페이지에 복제된다. index는 dds.css를 쓰지 않는 단일 파일 페이지라 공유할 곳이 없다 — 테스트가 셋을 같은 모양으로 고정한다.

**재검토 시점.** devslab.kr 다음으로 가족 제품이 하나 더 자기 뿌리에 같은 규칙을 넣을 때 — 그때 dds.css(또는 site-kit)의 기본값으로 올리고 각 제품의 375px을 함께 확인한다. D-029의 키커 자간 재검토와 같이 본다.

---

## D-029 — 한 언어 랜딩과 사업자 정보 바닥글: 헤더·푸터 선택 props 9가지 (2026-09-24)

**결정.** `SiteHeader`·`SiteFooter`에 선택 옵션을 더한다. 아무것도 넘기지 않는 소비자는 전과 같은 마크업을 받는다(모든 소비자에 적용되는 기본값 변화는 트레이드오프에).

1. `SiteHeader.locale`을 선택으로 — 없으면 언어 메뉴를 그리지 않는다(푸터 `locale`과 같은 `<Show>`).
2. `SiteBrand.label` → 헤더 브랜드 링크의 `aria-label`. 워드마크를 `logo`로 넘기고 `name: ""`이면 이름이 두 번 찍히지 않고, 푸터도 빈 `<strong>`을 그리지 않는다.
3. 좁은 화면 메뉴: Esc로 닫고 메뉴 버튼으로 포커스 복귀, 안의 링크를 따라가면 닫힘(같은 페이지 앵커 포함). 버튼(테마 전환)과 새 탭·새 창으로 여는 링크(`target`·수정 키)는 닫지 않는다. 헤더 안 요소의 핸들러가 이미 처리한 Esc(`defaultPrevented` — 국기 메뉴)와 `aria-modal` 요소 안에서 온 Esc(문서에 리스너를 다는 DDS Dialog는 이 핸들러 뒤에 돈다)는 그 컨트롤에 맡긴다.
4. 터치(`pointer: coarse`)에서 브랜드 링크·헤더·푸터·푸터 언어 링크 44px, 720px 이하 열린 메뉴의 링크는 44px 줄(간격 0 — 16px 간격의 글줄과 거의 같은 피치), 닫힌 좁은 헤더의 첫 줄은 버튼 크기와 무관하게 64px.
5. 붙는 헤더 아래에 섹션이 멈추게: `.site-hero, .site-section { scroll-margin-block-start: calc(var(--site-header-block-size, 64px) + space-8) }`. 헤더 높이는 사용자 속성 하나(`--site-header-block-size`, 기본 64px).
6. 히어로 키커의 자간·굵기를 사용자 속성으로: `--site-hero-eyebrow-tracking`(기본 `.18em`), `--site-hero-eyebrow-weight`(기본 `normal`).
7. `SiteFooter.details`(JSX) — 브랜드 줄 아래 블록(`.site-footer__identity` > `.site-footer__details`, 줄 간격 4px·자식 여백 0). 이때 행은 첫 줄 기준선 정렬(`first baseline`), 푸터 링크 줄은 기준선 정렬 — 터치에서 44px 링크의 글자가 브랜드·저작권 글자와 같은 높이. 푸터 로고의 16px 크기는 이름(`<strong>`) 옆 아이콘 마크에만(`:has(> strong)`) — `name: ""` 워드마크는 자기 크기.
8. `SiteFooter.linksLabel` — 링크 목록을 `<nav aria-label>`로 감싼다.
9. `SiteLink.emphasis` — 링크를 굵게(700, `text-primary`). 헤더 내비·푸터 링크·패밀리 링크 모두.

그리고 헤더·푸터가 `brand`(푸터는 `details`도)를 `createMemo`로 한 번만 읽는다 — 셸 밖에서 직접 마운트해도 D-027·D-028의 규칙이 지켜지게.

**계기.** FM덴탈서비스(부산 치과기공물 수거·배송, 가족 밖 첫 site-kit 소비자) 랜딩의 디자인 리뷰가 확인한 36건 중 9건이 "지금 kit으로는 그릴 수 없음"이었다. 한국어만 쓰는데 헤더가 언어 메뉴를 늘 그리고(`locale` 필수), 워드마크 링크에 이름을 줄 방법이 없고, 좁은 화면 메뉴가 Esc·링크 클릭에 닫히지 않아 `#contact`로 가도 열린 메뉴가 섹션을 가렸다. 바닥글에는 사업자 정보·주소를 둘 자리가 없고(브랜드 줄은 인라인 `<p>`라 `<address>`를 넣을 수 없음), 링크 묶음에 이름을 줄 수 없고, 개인정보처리방침을 다른 링크와 구분해 눈에 띄게 할 수 없었다(한국 사이트에서 요구되는 표시). 한글 키커에 `.18em` 모노 자간이 그대로 걸렸다.

**근거.**
- props는 **선택·가산**이다: 기존 소비자(VisionLinq·AskLinq·BookLinq·TraceLinq)의 마크업은 바뀌지 않는다 — `locale`을 넘기면 메뉴가 그대로 그려지고, `details`·`linksLabel`이 없으면 행 구조(`.site-footer__row > .site-footer__brand` + `ul`)도 그대로다. 테스트가 이 두 경로를 회귀 가드로 고정한다. 기하·동작 기본값은 모든 소비자에 적용된다(트레이드오프).
- 메뉴 닫힘은 모든 소비자의 결함이었다 — 같은 페이지 앵커 내비게이션은 문서를 바꾸지 않아 열린 메뉴가 남는다. 링크에서만 닫고 버튼에서는 두는 것은 "독자가 어딘가로 갔는가"로 가른 것.
- 44px은 스펙 §6의 모바일 최소선이고 버튼은 이미 `button.css`의 거친 포인터 규칙으로 44px이다(D-025와 같은 원리: 터치에서는 하한이 이긴다). 좁은 화면 메뉴 줄은 포인터와 무관하게 44px — 줄 목록이라 간격 16px의 글줄(약 40px 피치)과 시각 변화가 거의 없다.
- 키커 자간은 `:lang(ko)` 규칙이 아니라 사용자 속성으로 열었다: 한국어 키커를 쓰는 다른 가족 제품(AskLinq·VisionLinq)의 현재 모습을 이 결정이 바꾸지 않게. 각 제품이 자기 랜딩 뿌리에서 정한다.
- `details`·`brand`를 메모로 한 번 읽는 것은 D-027(셸)·D-028(StatusBanner)의 "kit은 받은 JSX를 한 번만 읽는다"를 헤더·푸터 자체로 넓힌 것 — `tests/site-kit-landing-chrome-hydration.test.mjs`가 게터 props로 직접 마운트한 헤더·푸터를 **개발 빌드**로 하이드레이션해 예외 0·잃은 키 0을 고정한다(메모를 직접 읽기로 바꾸면 `Hydration Mismatch`로 실패함을 확인).

**반려한 대안.**
- **FM이 자기 헤더·푸터를 그림** — 가족 셸을 벗어나면 D-027의 하이드레이션 규율·국기 메뉴·스킵 링크를 다시 구현하게 되고, 메뉴 닫힘 같은 전 소비자 결함은 kit에 남는다.
- **`messages`에 `footerLinksLabel` 키 추가** — 필수 키라 모든 소비자의 카탈로그가 깨진다(런타임 폴백은 금지 규칙). 선택 prop으로.
- **한글 키커 자간을 `html:lang(ko)`로 0** — 타이포로는 맞지만 다른 제품의 현재 랜딩을 소리 없이 바꾼다. 필요해지면 그 제품들과 함께 기본값을 바꾼다.
- **`SiteLink.emphasis`를 `<strong>`으로** — 링크 안 강조 요소는 이름에 섞여 읽힐 뿐 뜻을 더하지 않는다. 클래스(`site-link--emphasis`)로 모양만.

**트레이드오프.** 모든 소비자에 적용되는 기본값이 있다 — 사전 리뷰가 소비자별로 잰 값:
- 좁은 화면의 닫힌 헤더는 위아래 패딩 대신 첫 줄 높이(64px)로 만든다. `.site-header__inner`는 dds 클래스가 아니라 전역 `box-sizing: border-box` 리셋이 없는 제품에서는 content-box라, 휴대폰 헤더가 **89px → 65px**(TraceLinq·BookLinq, 이전엔 64px 최소 높이 + 위아래 12px 패딩), 메뉴 버튼이 44px인 제품은 69px → 65px(AskLinq 터치, VisionLinq). 데스크톱(65px)과 같아지고 스크롤 간격도 맞게 되지만, 두 제품의 휴대폰 모양이 요청 없이 바뀐다 — 올릴 때 375px 시각 확인이 필요하다. 64px보다 큰 로고를 쓰는 소비자는 `--site-header-block-size`를 올리고, **`:root`나 `.site-shell`에 정해야** 섹션 간격까지 따라온다(`.site-header`에 정하면 헤더만 바뀜).
- 열린 메뉴: 링크는 간격 0의 44px 줄, 컨트롤 줄 아래 12px(이전엔 헤더 전체 패딩). 첫 링크가 헤더 윗변에서 조금 더 내려간다.
- 터치 기기에서 가족 전 제품의 브랜드 링크·바닥 링크가 44px 누르는 면(이전엔 글줄 높이) — 바닥 링크 줄이 높아진다. 브랜드 링크는 inline에서 inline-flex(가운데 정렬)로.
- 메뉴가 Esc·링크 따라가기로 닫힌다(전 소비자의 결함 수정).
- **타입 변경**: `SiteHeaderProps["locale"]`이 선택이 되어, 그 값을 `SiteHeaderProps`에서 읽는 코드는 좁혀야 한다 — BookLinq `MarketingFrame`의 `props.header.locale.locale`이 `tsc --strict`에서 TS18048. 필수로 두고 컴포넌트 인자만 넓히는 안은 FM이 셸의 `header`로 `locale`을 빼고 넘길 수 없어 반려; 대신 changeset에 적고 BookLinq는 올릴 때 `SiteHeaderProps & { locale: LocaleState }`로 좁힌다(늘 넘기므로 정확). 브라우저 기하는 `tests/browser/site-kit.spec.ts`가 마우스·터치 두 포인터로 고정한다(main의 CSS로 돌리면 5개 실패 확인).

**재검토 시점.** 한국어 키커를 쓰는 두 번째 제품이 자간 0을 원할 때(그때 `:lang(ko)` 기본값), 헤더가 두 줄 이상 높이를 가져야 하는 소비자가 나올 때, 또는 TraceLinq·BookLinq가 휴대폰 헤더의 이전 높이를 원할 때(그때 패딩 경로를 옵션으로).

---

## D-028 — 부품은 `children`도 한 번만 읽는다: `StatusBanner`의 이중 읽기 (2026-09-16)

**결정.** `StatusBanner`가 `props.children`을 `createMemo`로 한 번 읽어, 진위 검사와
삽입이 같은 해석값을 쓴다. D-027이 셸의 `header`/`footer`에 세운 규칙("kit은 받은
것을 한 번만 읽는다")을 자식에도 적용한 것이다. `tests/site-kit-status-banner-hydration.test.mjs`가
배너 둘을 인라인 `<ul><For>…</For></ul>` children으로 서버 렌더 → **Solid 개발 빌드**
(`--conditions=browser --conditions=development`)로 jsdom 하이드레이션까지 돌려
예외 0·잃은 서버 키 0을 고정한다(`verify:site-kit:ui`).

**계기.** BookLinq가 D-027 규율을 자기 셸에 적용하고 브라우저 하이드레이션 게이트를
새로 돌리자(jlc488/booklinq#51) `/status`가 `vite dev`에서 site-kit의 에러 레이아웃을
그렸다. 원인은 `{props.children && <div>{props.children}</div>}` — 컴파일된 JSX
children은 게터라 첫 읽기가 목록과 그 아래 `<li>` 전부를 만들어 버렸고, 그 요소들은
서버 HTML에 없는 하이드레이션 키를 소모했다. BookLinq는 목록을 const로 한 번 만들어
넘기는 우회로 출하하고 kit 건으로 넘겼다.

**재현이 가르쳐 준 것.** 프로덕션 빌드로는 이 버그가 *보이지 않는다*. 서버와
클라이언트가 버려지는 읽기에서 같은 수의 키를 낭비하므로 카운터는 어긋나지 않고,
클라이언트가 없는 키를 조회하면 `getNextElement`가 조용히 템플릿을 복제한다 —
잃은 키 0, 화면 정상. 첫 두 판의 테스트(평문 `<p>`, 그다음 BookLinq와 같은 `For`
목록)가 미수정 kit에서 초록이었던 이유다. 개발 빌드는 같은 자리에서 `Hydration
Mismatch`를 던진다(`web/dist/dev.js`). 그래서 이 테스트는 개발 빌드로 하이드레이션한다
— 낭비된 키에 대해 진실을 말하는 쪽이 그쪽이고, 모든 소비자의 dev 서버가 도는 빌드도
그쪽이다. 수정 전 빨강(`hydration key: 0010`), 수정 후 초록 확인.

**대안.** ① 소비자가 children을 const로 만들어 넘기기(BookLinq의 우회) — 규율은
잊히고, 부품이 한 번만 읽으면 규율 없이도 맞다. ② `children()` 헬퍼(solid-js) — 배열
평탄화까지 하지만 여기선 필요 없고, 셸과 같은 `createMemo` 관용구 하나가 낫다.
③ 진위 검사 제거(항상 `<div>` 렌더) — 자식 없는 배너에 빈 상자가 남는다.

**트레이드오프.** 메모는 children이 신호에 의존하면 그때 재평가된다(소비자 패턴의
원래 비용). 기존 `tests/site-kit-hydration.test.mjs`는 여전히 프로덕션 빌드로
돈다 — D-027의 결함은 프로덕션에서도 키가 어긋나는 종류라 그쪽이 맞고, 이 테스트는
개발 빌드만이 잡는 종류라 그쪽이 맞다.

**재검토.** `NotFoundLayout`·`ErrorLayout`·`LegalLayout`은 children을 한 번만 읽는다
(삽입만). 조건부 렌더가 새로 붙는 부품은 같은 메모 관용구를 쓰고 이 테스트 모양으로
고정한다. npm 발행이 OIDC E404로 막혀 있어(소유자 액션) 이 수정은 0.12.2에 실린다.

---

## D-027 — 셸은 header/footer를 한 번만 읽고, 빈 스프라이트는 스스로 본문을 로드한다 (2026-09-16)

**결정.** `MarketingShell`이 `props.header`·`props.footer`를 `createMemo`로 한 번
읽어 `SiteHeader`/`SiteFooter`에 펼친다. `FlagSprite`의 브라우저 분기는
"하이드레이션 중인가"(`sharedConfig.context`)가 아니라 "엘리먼트에 자식이
있는가"로 서버 HTML 유무를 판정하고, 비어 있으면 `loadFlagBodies`를 부른다.
`tests/site-kit-hydration.test.mjs`가 서버 빌드로 렌더 → 브라우저 빌드로 jsdom
하이드레이션까지 돌려 헤더 요소가 하나도 재생성되지 않고 심볼 14개가 살아남는지
고정한다(stage3-4 게이트).

**계기.** AskLinq가 site-kit 0.12.0을 소비하자(D-026 파비콘 작업의 부수 bump)
국기 메뉴가 모든 브라우저에서 빈 칸이 됐다. 서버 HTML엔 심볼 10개가 있었고,
라이브 DOM에선 `<details class="site-locale-flag">`만이 아니라 헤더 요소 대부분에
`data-hk`가 없었다 — 즉시 만들어진 `actions` 앵커 둘만 키가 맞았다. 원인:
`header={{ …, actions: <>…</> }}`는 게터로 컴파일되고, 셸이 `{...props.header}`로
펼치면 prop을 읽을 때마다 리터럴이 재평가되며 그 안의 즉시 JSX가 매번 다시
만들어져 하이드레이션 키를 소모한다. 서버(문자열, 소수 읽기)와 클라이언트(반응형,
다수 읽기)의 횟수가 달라 그 뒤 키가 전부 어긋났다. 스프라이트 이전(≤0.9,
`<select>` 변형)에서도 같은 재생성이 있었을 테지만 재생성된 `<select>`는
멀쩡히 동작하므로 아무도 못 봤다 — 스프라이트는 서버 HTML에만 사는 첫 부품이었다.

**대안.** ① 소비자에게 `get actions()` 규율 요구(AskLinq 셸은 `logo`에 이미 그
주석을 달아 두고 `actions`에서 어겼다 — 규율은 잊히고, 셸이 한 번만 읽으면 규율
없이도 맞다). ② `FlagSprite`의 uid를 국가 목록 해시로 결정적으로 만들기 — 재생성
자체를 막지 못한다. ③ D-020을 되돌려 브라우저 번들에 본문 재탑재 — 115KB를
되돌리는 데다 근본 원인(키 드리프트)은 남는다.

**트레이드오프.** 메모는 `props.header`가 신호에 의존하면 그때 재평가되고 즉시
JSX도 다시 만들어진다(소비자 패턴의 원래 비용). 빈 스프라이트 로드는 드리프트가
남은 소비자에게 110KB 청크 fetch로 국기를 살린다 — 증상 완화이지 드리프트 해소는
아니라서, 테스트는 "재생성 0"을 별도로 단언한다.

**재검토.** Solid 2/dom-expressions가 하이드레이션 키 부여 방식을 바꾸면 테스트가
먼저 알린다. 셸 밖에서 `SiteHeader`를 직접 쓰는 소비자는 여전히 자기 props를
한 번만 읽어야 한다(README).

---

## D-026 — 파비콘 `<link>` 묶음은 site-kit이 정하고, 파일은 linq-brand가 만든다 (2026-09-14)

**결정.** `@devslab/site-kit`에 `brandIconLinks({ basePath })`와 `BRAND_ICON_FILES`를
두고, `toTanStackHead(metadata, { icons })`가 옵트인으로 덧붙인다. 묶음은 넷으로
고정: `favicon.svg`(먼저), `mark-48.png`(`48x48`), `favicon.ico`(`16x16 32x32 48x48`),
`apple-touch-icon.png`(`180x180`). 파일 자체는 계속 `@devslab/linq-brand`가
`dist/<product>/`에 만든다 — site-kit은 그 이름을 부를 뿐 그리지 않는다.

**계기.** AskLinq 검색 결과 파비콘이 마크 교체(D-125, 2026-09-03) 열흘 뒤에도 옛
물음표였다. 프로덕션 파일은 이미 새 마크였고, 원인은 둘: web-next 컷오버가 레거시
head의 `<link rel="icon">`을 옮기지 않아 크롤러가 `/favicon.ico` 폴백만 봤고, 그
파일이 32px PNG라 구글 권장(48px 초과)에 미달했다. 그리고 확인해 보니 가족 넷이
각자 다른 조합이었다 — VisionLinq는 svg+ico(`any`)+apple, BookLinq는
svg+32png+ico(`48x48`)+apple+manifest, TraceLinq는 자기 head, AskLinq는 없음.
같은 패키지 파일을 네 가지로 부르고 있었으니 공통 자리는 head를 만드는 site-kit이다.

**대안.** ① linq-brand 레지스트리에 링크 목록을 싣기 — 레지스트리는 프레임워크
중립 자산 목록이고 `<link>` 속성(rel/sizes/type)은 head의 어휘라 반려. ② 각 제품이
계속 자기 head에 쓰기 — 지금 네 가지로 갈라진 그 상태. ③ `toTanStackHead`가 항상
아이콘을 내기 — 제품이 파일을 어디서 서빙하는지 어댑터가 모르고, 404 나는
아이콘을 링크한 head는 안 링크한 head보다 나쁘므로 옵트인.

**트레이드오프.** `basePath`는 같은 오리진 경로만 받는다(CDN URL은 RangeError) —
아이콘은 제품이 직접 서빙한다는 전제를 코드로 둔다. manifest 링크는 묶음에 넣지
않았다: PWA 매니페스트는 제품마다 내용이 달라 링크만 공통화해도 파일은 못 만든다.

**재검토.** linq-brand가 파일 이름이나 크기 세트를 바꾸면 `BRAND_ICON_FILES`와
같은 PR에서 움직여야 한다(두 레포라 자동 게이트 없음 — 소비자 테스트가 서빙
바이트의 sha를 패키지 checksums와 대조하는 것이 유일한 그물). 구글이 요구 크기를
바꾸면 `mark-48.png` 항목만 바뀐다.

---

## D-025 — 테이블 안 버튼: 행 높이는 고정, 터치에서는 하한이 이긴다 (2026-09-13)

**결정.** VisionLinq(VL-058)가 DDS 0.11.0으로 옮긴 뒤에도 제품 쪽에 남겨 둔
테이블 규칙 네 가지를 DDS의 일반형으로 `packages/dds-css/src/table.css`에
올린다: 셀 안 `<code>`는 13px 모노, 행 액션(`.dds-table__actions .dds-btn`)은
크기 수식자와 무관하게 32px·줄바꿈 금지·액션 셀 세로 패딩 4px,
`.dds-btn--sm`을 담은 셀도 패딩 4px, `.dds-table--dense`에서는 행 액션과
모든 `.dds-btn--sm`이 24px(패딩 0), `.dds-table-wrap--tall`은
`border-collapse: separate`. 그리고 `@media (pointer: coarse)`에서 이
버튼들을 전부 44px로 되돌린다.

**근거.** 행 높이가 제각각인 표는 깨져 보인다 — VisionLinq에서 버튼이 있는
행이 약 53px로 이웃 40px 행을 밀어 균일 행 높이 하네스를 깨뜨렸다. 그런데
이 규칙들(특이도 0,2,0·0,3,0)은 `button.css`의 거친 포인터 규칙
`.dds-btn, .dds-btn--sm { min-block-size: 44px }`(0,1,0)을 특이도로 이긴다.
여기서 다시 선언하지 않으면 테이블이 폰에서 모든 액션을 스펙 §6의 44×44
아래로 **조용히** 줄인다 — 규칙 텍스트만 봐서는 보이지 않는 결과라서
`tests/browser/table.spec.ts`가 실제 캐스케이드로 고정한다(거친 포인터 블록을
지우면 32px이 나와 실패함을 확인). VisionLinq의 제품 규칙은 `min-block-size`만
줬지만 일반형은 패딩까지 정한다: 기본 크기 버튼은 8+8px 패딩 때문에
`min-block-size: 32px`로도 34px이고, `--sm`은 4+4px 패딩 때문에 24px로
안 내려간다(26px) — 수치는 브라우저 측정으로 확인. 액션 셀 밖의 `--sm`
버튼(id 옆 복사 버튼)도 같은 문제라 그 셀도 패딩을 줄인다
(`td:has(.dds-btn--sm)`): 기본 밀도에서는 10px 패딩으로 53px 행이 되고, 밀집
표에서도 24px 버튼+6px 패딩+1px 테두리가 37px로 36px 행을 1px 넘는다(첫
스크린샷 검토에서 긴 래퍼 표의 복사 버튼 행이 튀어나와 발견). VisionLinq의 `.console-copy`처럼 제품
클래스에 묶지 않고 `--sm`에 건 것은 VisionLinq의 복사·행 버튼이 전부
`dds-btn--sm`이기 때문이다.

**반려한 대안.**
- **터치에서도 32/24px 유지** — 행 높이 균일성은 시각 규칙이고 44px은
  접근성 최소선이다. 둘이 부딪히면 최소선이 이긴다.
- **VisionLinq 규칙 그대로(`min-block-size`만)** — 그 제품의 `--sm` 버튼에서만
  참이고, DDS 일반형으로는 기본 크기 버튼에서 거짓이 된다.
- **`.console-copy` 같은 복사 버튼 전용 클래스 신설** — 컴포넌트가 아닌
  배치에 이름을 붙이는 셈이고, 같은 치수가 필요한 행 버튼에는 적용되지
  않는다.

**트레이드오프.** 거친 포인터에서는 버튼 있는 행이 더 크다(44px + 8px 패딩) —
그 화면의 균일 행 높이는 터치 기기에서 보장되지 않는다. `.dds-table--dense`
안의 `--sm` 버튼은 액션 셀 밖에서도 24px이 되므로, 밀집 표에서 32px 작은
버튼을 원하면 `--sm`을 쓰면 안 된다. `:has()`에 기대므로 `:has()` 미지원
브라우저에서는 셀 패딩이 줄지 않는다(행이 몇 px 커질 뿐 기능은 그대로).

**재검토 시점.** 터치 표면에서 쓰는 콘솔이 나와 행 높이 요구가 실제로
생길 때, 또는 두 번째 소비자가 밀집 표에서 24px이 아닌 작은 버튼을 필요로 할 때.

---

## D-024 — `ConsoleShell` 드로어의 40px 터치 타깃: 이식 그대로 두고 기록만 (2026-09-13)

**결정.** `docs/design-system.ko.md` §6은 모바일 터치 타깃 최소 44×44를
못박는다. 900px 미만 드로어에서 `.dds-console-rail__toggle`은 2.5rem(40px,
`console-shell.css:142`)이고 `.dds-console-rail__item`도
`min-block-size: var(--dds-space-40)`(`console-shell.css:270-272`)이다 —
둘 다 이 규칙에 못 미친다. 두 값 모두 VisionLinq가 실제로 출하한 콘솔에서
그대로 가져온 것이고, 이번 결정은 **그 기하를 바꾸지 않고 이탈만 기록**하는
것이다.

**근거.** 이번 단계의 존재 이유는 VisionLinq 콘솔 컴포넌트를 DDS로
"이식"하는 것이지 재설계하는 것이 아니다 — 치수를 지금 바꾸면 이식이
아니라 변형이 되고, 이 세션에는 드로어를 실제로 렌더링해 시각 확인할
방법이 없다(리뷰 코멘트 그대로: "화면 포크 금지, 기술자 한 곳에서 파생"과
같은 정신으로, 검증 못 한 채 고치는 것이 검증된 이식을 그대로 두는 것보다
더 위험하다). 44px로 늘리면 레일 폭·아이템 줄바꿈·배지 정렬이 달라질 수
있는데 이 세션은 그 결과를 눈으로 확인할 수 없다.

**트레이드오프.** DDS가 자기 §6 최소선을 스스로 어기는 컴포넌트를 낸다 —
모바일 드로어에서 토글 버튼과 내비 항목이 명목상 44px 터치 타깃에 못
미친다. 다음에 이 컴포넌트를 실제 터치 화면에서 쓰는 제품이 이 갭을
물려받는다.

**재검토 시점.** `ConsoleShell`을 실제 터치 표면(모바일 웹 콘솔 등)에서
쓰는 첫 제품이 나오거나, 드로어에 대한 시각 검증 패스가 도는 시점 — 둘 중
먼저 오는 쪽에서 40px을 44px로 올릴지, 아니면 이 규칙에 명시적 예외를
등재할지 결정한다.

---

## D-023 — 카나리의 first-party 의존성 예외: `workspace:` + 정확한 링크 버전 (2026-09-12)

**결정.** compatibility-canary의 의존성 게이트(`verify-dependencies.mjs`)는
`@devslab/*` 이름을 compatibility-matrix 바이트 비교에서 면제하되, 그 대신
`workspace:` 프로토콜을 쓰면서 **현재 링크된 lockstep 버전과 정확히 같은
값**을 명시해야 통과하도록 좁힌다 — `workspace:*`나 `workspace:^0.10.0`처럼
`pnpm add --workspace`가 기본으로 쓰는 범위 표기는 실패한다.

**근거.** `workspace:` 문자열 자체는 서드파티 호환성 정보를 담지 않으므로
compatibility-matrix와 바이트 단위로 비교할 대상이 없다 — 이게 면제의
근거다. 하지만 면제가 핀을 빼는 길이 되면 안 된다: `@devslab/dds-table`을
카나리에 추가하면서, `workspace:` 프로토콜을 쓰는지만 확인하던 기존 규칙이
`workspace:*`나 `workspace:^0.10.0`도 조용히 통과시킨다는 것이 드러났다.
그건 이 가족의 버전 이야기(lockstep semver — 소비자는 자기가 소비하는
정확한 버전을 안다)가 기대는 보증을 깨는 구멍이다.

**트레이드오프.** 검사가 하나 늘었다 — lockfile의 specifier 확인에 더해,
`node_modules`에 실제로 링크된 패키지의 `version`을 읽어 선언된 핀과
대조한다. dds 패키지를 릴리스할 때마다 카나리의 `workspace:` 핀도 그 버전
문자열을 따라가야 한다(이미 lockstep이 강제하던 규율을 이제 카나리 스스로도
검증한다는 뜻).

**재검토 시점.** 없음 — 이 검사가 실패하는 유일한 경우는 실제로 핀이
드리프트한 경우다.

---

## D-022 — StatusPill: 닫힌 도메인은 throw, 열린 도메인은 원문 렌더 (2026-09-12)

**결정.** `dds-solid`의 `createStatusPill`이 tone도 label도 없는 미지 값
(`domain.value`)을 만나면 두 갈래로 갈린다: 그 도메인이 `openDomains`에
없으면(닫힌 도메인) throw, 있으면(열린 도메인) 값을 알파벳 그대로 `<code
data-status>`로 렌더링한다.

**근거.** 프로덕션 크래시가 이 규칙을 가르쳤다 — VisionLinq의 역할 알약이
조직 역할 5개만 알고 나머지는 throw했는데, 실제로는 그 필드가 열린 문자열
계약이라 API 키의 `project.*` 스코프 같은 값이 멤버십 행에 섞여 들어왔고,
API 키를 한 번이라도 발급한 고객의 화면이 통째로 깨졌다(에러 경계가 엉뚱한
화면 이름을 띄우고 재시도 버튼은 영원히 실패). 닫힌 도메인의 미지 값은
스키마가 새 케이스를 얻었는데 카탈로그가 못 따라간 것이므로, 조용히 넘기면
잘못된 상태를 사실처럼 보여주는 셈이라 throw가 맞다. 열린 도메인의 미지
값은 고객 데이터이고, 화면을 죽여선 안 된다.

**트레이드오프.** `openDomains`는 `tones`가 이미 선언한 도메인 중에서만
고를 수 있다(`NoInfer<D>`로 강제) — 이 옵션이 도메인 집합 자체를 넓히거나
좁히는 문이 되면 "닫힌 도메인"이라는 말 자체가 무너진다. 대신 도메인이
열려 있는지 닫혀 있는지는 소비자가 매번 선언해야 하고, 닫아야 할 도메인을
실수로 열어 두면 스키마 드리프트를 조용히 놓치는 대가를 치른다.

**재검토 시점.** 열린 도메인의 원문 렌더링이 실제로 사용자를 혼란스럽게
한다는 신호가 나오면 — 원문 대신 "알 수 없음" 같은 사람 말 폴백을 검토한다.

---

## D-021 — `@devslab/dds-table`: 정렬은 타입이 정하고, 페이징은 링크, 접기는 CSS (2026-09-12)

**결정.** `@devslab/dds-table`을 새 패키지로 추가한다. `DataTable` 하나와
`Column<T>`/`DataTableLabels` 타입만 내보낸다. TanStack Table을
`@tanstack/solid-table@9.2.4`에 캐럿이 아니라 정확히 고정한다. 컴포넌트 안에서
넷을 확정한다 — 정렬은 타입(`sort: "client" | { statedOrder: string }`)이
정하고, 페이징은 버튼이 아니라 링크(`page.nextHref`)이고, 컬럼 접기는
JavaScript가 아니라 CSS(`fold: true`)이고, 어휘(`DataTableLabels`의 모든
필드)는 소비자가 주입한다. 테이블 CSS(`.dds-table*`)는 `dds-table` 패키지가
아니라 `dds-css`(`packages/dds-css/src/table.css`)에 둔다. `@devslab/dds-table`을
`.changeset/config.json`의 `fixed` 그룹에 추가해 dds-tokens·dds-css·
dds-icons·dds-solid·site-kit과 같은 버전 열차로 움직이게 한다.

**근거.** dds-table은 compatibility-canary가 이미 검증해 둔 프레임워크
스택 위에 얹히는 컴포넌트이므로, 그 스택의 patch/minor 자유도를 스스로
가질 이유가 없고 캐너리가 한 번도 보지 못한 TanStack 버전이 슬쩍 들어오는
길을 정확한 핀이 원천 차단한다. `"client"` 정렬은 테이블이 전체 목록을
메모리에 들고 있다는 뜻이라 정렬 버튼이 안전하다(재정렬 대상이 곧 표시
대상 전체이므로). `{ statedOrder }`는 서버가 정렬해 커서로 페이징한 한
페이지만 보여준다는 뜻 — 이때는 `sortBy`가 있는 컬럼이라도 버튼을
렌더링하지 않는다. 한 페이지만 재정렬하면서 "전체를 정렬했다"처럼 보이는
버튼은 데이터를 조용히 거짓 보고하는 것이기 때문이다. 대신 실제 순서를
`statedOrder` 문장으로 테이블 위에 찍는다. 커서 페이징 목록은 결국 쿼리
문자열만 다른 URL이므로, 진짜 링크여야 JavaScript가 꺼져 있어도, 하이드레이션
전에도, 브라우저의 "새 탭에서 열기"에서도 그대로 동작한다. 컬럼 접기는
`dds-css`의 미디어 쿼리(`@media (max-width: 56.25rem)`)가 `[data-fold]`를
숨기는 것으로 충분하다 — resize observer도, 뷰포트별 재렌더도, 정렬·페이징
상태와 맞춰야 할 동기화 비용도 없다. DDS는 소비자 사용자가 어떤 언어를
읽는지 알 수 없으므로, 방문자가 읽는 어떤 단어도 컴포넌트가 스스로
렌더링하지 않는다. 테이블 CSS를 `dds-css`에 두는 것은 이 레포의 다른
프레임워크 컴포넌트 전부가 시각 언어를 그 자리에 두는 기존 패턴을 그대로
따른 것이고, CSS만 필요한 소비자가 `dds-table`(과 그 TanStack 의존성) 전체를
끌어올 필요를 없앤다.

**반려한 대안.**
- **프리미티브(`Th`/`Td`/`useDataTable`) 노출** — 소비자가 하나뿐인 지금
  API 표면을 두 벌 유지할 이유가 없다. 두 번째 소비자가 `DataTable`의
  props로 표현 안 되는 모양을 요구할 때로 미룬다(`tests/dds-table-contracts.test.mjs`가
  소스 레벨로 고정 — `Th`·`Td`·`useDataTable`이 `index.ts`에 등장하면
  실패).
- **`stockFeatures`(TanStack의 기본 기능 묶음)** — 페이지네이션·필터링
  기능이 통째로 딸려 들어오는데, 이 컴포넌트를 부르는 곳은 언제나 메모리
  전체 목록(`sort="client"`)이거나 이미 페이지가 나뉜 서버 응답
  (`page.nextHref`)이라 그 기능이 발화할 일이 없다 — 모든 소비자의 번들
  무게만 늘린다.
- **TanStack의 페이지네이션 기능** — 그 기능을 쓰면 "다음"이 클라이언트
  상태를 바꾸는 버튼이 된다. 이 컴포넌트가 원하는 건 정반대(JavaScript
  없이도 동작하는 링크)라 애초에 채택할 수 없다.

**트레이드오프.** `@devslab/dds-table`을 `fixed` 그룹에 넣은 대가: dds-table
하나만 바뀐 패치도 dds-tokens·dds-icons·dds-css·dds-solid·site-kit **다섯
개를 전부 함께 올린다.** 그 다섯 중 아무것도 가져다 쓰지 않는 소비자도
자기가 손댈 수 없는 버전 처올림을 받고, 릴리스 노트는 실제로는 바뀌지
않은 패키지 이름을 나열하게 된다. 이 값은 "우리는 전부 0.11.0이다"를
검증 가능한 사실로 만들기 위한 것이고, 이 계획의 전역 제약("DDS 패키지는
한 버전 열차로 움직인다")이 요구하는 값이라 감수한다 — `fixed` 그룹에
넣기로 판단한 시점(이 패키지를 그룹에 넣으라고 정한 결정)에서 이미
치르기로 한 대가였는데 그 결정 당시엔 이 엔트리에 적히지 않았다. 두
번째: TanStack을 캐럿이 아니라 정확한 값으로 고정했으므로, 라이브러리가
움직여도 자동으로 따라가지 않는다 — compatibility-canary가 새 버전을
검증한 뒤에만 사람이 직접 핀을 올려야 한다.

**재검토 시점.** 두 번째 소비자가 `DataTable`의 props로 표현 못 하는 테이블
모양을 요구할 때 — 프리미티브 노출을 다시 본다. `fixed` 그룹의 버전 처올림이
소비자에게 실제 마찰(체크아웃마다 5개 패키지를 이유 없이 다시 받는 것)로
측정되면 — 그룹 분리(dds-table을 자기 버전 라인으로 빼는 것)를 다시 본다.

---

## D-020 — 국기 아트워크는 서버가 쓰고 브라우저는 `<use>`한다 (2026-09-08)

**결정.** `LocaleMenu variant="flag"`는 메뉴당 `<symbol>` 스프라이트 하나(나라당
본문 하나)를 렌더링하고 모든 국기를 `<svg><use href="#…">`로 참조한다. 스프라이트
마크업은 **서버 빌드만** 쓴다(`src/solid/flag-bodies.server.ts`, 서버 Vite·Vitest
설정이 alias). 브라우저 빌드(`dist/solid.js`)는 본문을 정적으로 import하지 않고
동적 `import()`(자기 청크 `dist/flag-bodies.js`)로만 닿으며, 그마저 서버 HTML 없이
렌더링될 때(하이드레이션이 아닐 때 — `sharedConfig.context` 부재)만 실행한다.
생성기는 `flags.mjs` 하나 대신 `flag-countries.mjs`(로케일→나라, 300바이트)와
`flag-bodies.mjs`(본문 110 KB)로 나누고 `flags.mjs`는 둘을 합친 공개 서브패스로
남는다(API 무변경, `flagCountryFor`·`FLAG_VIEWBOX` 추가). `pnpm check`가 최소
소비자(`fixtures/bundle-probe`)를 실제 Vite로 빌드해 본문이 메인 청크로 돌아오면
실패한다.

**근거.** TraceLinq 랜딩(D-017 첫 소비자)의 클라이언트 메인 청크가 빈 스캐폴드
대비 ~147 KB 커졌고, 그 크기가 `dist/solid.js` 통째(138 KB)와 같아 tree-shaking
실패로 보였다. 최소 소비자로 재현하니 **tree-shaking은 되고 있었다** — 전부
import해도 헤더만 import한 것보다 13 KB 클 뿐. 남은 115 KB는 국기 SVG 14개
(스페인 문장 하나가 85 KB)로, `LocaleMenu`가 `variant`를 **런타임에** 분기하므로
`select` 변형을 쓰는 소비자도 헤더 하나로 국기 전부를 실었고, `Flag`가 effect
안에서 `innerHTML`을 다시 써서 하이드레이션에도 본문이 필요했다. 즉 패키징이
아니라 **데이터가 있는 자리**의 문제다. `preserveModules`나 컴포넌트별
서브패스는 이 바이트를 한 개도 못 뺀다 — 헤더가 정당하게 그 분기에 닿기 때문.

**측정.** 최소 소비자(Vite + vite-plugin-solid, `SiteHeader`만): 147.5 KB /
gzip 38.8 KB → 42.8 KB / gzip 15.1 KB. `dist/solid.js`: 138.2 KB / gzip 32.5 KB →
28.7 KB / gzip 8.2 KB. TraceLinq 랜딩 실측은 changeset에.

**트레이드오프.** ① 스프라이트는 `display:none`이 아니라 0×0 절대배치 — 참조된
clipPath·그라디언트가 `display:none` 트리에서는 해석되지 않는 브라우저가 있다.
② 클라이언트 전용 렌더(서버 HTML 없음)는 국기가 한 박자 늦게 찬다 — 가족 제품은
전부 SSR이라 실제 경로가 아니며, jsdom 테스트는 `await`한다. ③ 서버 HTML에는
본문이 여전히 실린다(메뉴당 나라마다 한 번 — 이전엔 현재 로케일이 두 번).
페이지 무게 ~115 KB는 그대로다; 국기를 **가져오는 파일**(`<img src>`, 브라우저
캐시)로 옮기면 그것도 사라지지만 소비자마다 정적 파일 서빙이 필요한 API 변경이라
별도 결정. ④ D-017의 "제품은 아트워크를 싣지 않는다"는 유지 — 여전히 site-kit
데이터, 자리만 바뀜.

**재검토 시점.** 서버 HTML 무게가 문제로 측정되거나 SSR 없는 소비자가 생기면
(그때 `<img src>` + 소비자 정적 서빙 헬퍼를 검토한다).

## D-019 — SSR에서 선택 상태는 `<option selected>`, `<select value>`가 아니다 (2026-09-05)

**결정.** `SelectLocaleMenu`가 `<select value={...}>` 대신 현재 로케일의
`<option>`에 `selected`를 단다.

**근거.** `<select>`에는 `value` 콘텐츠 속성이 **존재하지 않는다** — DOM
프로퍼티일 뿐이다. 브라우저에서는 Solid가 프로퍼티로 대입해 동작하지만,
SSR은 마크업이 문자열이라 `value="en"`이 브라우저가 무시하는 속성으로
직렬화된다. 결과적으로 **모든 방문자가 모든 언어에서 `option[0]`을 자기
현재 언어로 봤고**, 그 컨트롤을 건드리면 방금 자기 언어였던 것이 아니라
첫 번째 언어로 바뀌었다. BookLinq 배포 워커에서 발견 — 유닛/SSR 테스트는
전부 초록이었다.

**트레이드오프.** 없다. `selected`는 실제 콘텐츠 속성이고 클라이언트 동작도
동일하다.

**재검토 시점.** 없음. 회귀 테스트가 SSR 마크업에 직접 어설션한다
(`ssr.test.tsx`, "marks the current option selected").

---

## D-018 — 제품은 가족 밖 언어를 가질 수 있다: 로케일 레지스트리 (2026-09-05)

**결정.** 로케일을 다루는 site-kit 헬퍼 전부가 **레지스트리**를 받는다.
`defineLocaleRegistry({ extra })`가 가족 14개 + 제품 언어로 레지스트리를
만들고, `validateCatalogs`·`buildMetadata`·`buildSitemap`·`localizedPath`·
`localizedUrl`·`LocaleMenu`·`SiteHeader`가 이를 옵션으로 받는다. 인자를
안 주면 가족 레지스트리 — 기존 소비자는 바이트 단위로 동일하다.

가족 목록(`LOCALES`)은 **넓히지 않는다.** 추가 로케일은
`flagCountry`로 이 패키지가 이미 벤더링한 국기를 지목한다(`FLAGS_BY_COUNTRY`).

**근거.** `LOCALES`는 devslab.kr이 마케팅하는 언어 목록이지 모든 제품의
목록이 아니다. BookLinq는 인도 살롱에 팔고, 그 어시스턴트는 이미 타밀·
텔루구·벵골·마라티·구자라티·칸나다로 답한다. 그 6개를 가족 목록에 넣으면
AskLinq와 devslab.kr의 피커에 번역이 없는 항목 6개가 생기고, 안 넣으면
BookLinq 웹이 제품이 하는 일에 대해 거짓말을 한다. 그래서 가족은
메커니즘을 갖고 제품이 자기 명사를 댄다(D-113 관용구).

국기를 제품이 싣게 하지 않은 이유: 국기 데이터는 라이선스가 있고, 생성되며,
여기서 보안 스캔을 거친다. 그리고 인도 언어 7개가 정당하게 국기 하나를
공유한다 — 국기는 나라를 가리키지 언어를 가리키지 않는다.

**같이 고친 것.** `localeAttributes`가 `dir`을 정의에서 읽는다. 이전 형태는
`canonical === "ar" ? "rtl" : "ltr"`이었고, 이는 아랍어가 가족의 유일한 RTL
언어인 동안에만 참이었다 — 우르두어나 히브리어를 추가한 제품은 모든 테스트가
초록인 채로 좌횡서로 렌더됐을 것이다.

**트레이드오프.** 레지스트리를 안 넘기면 조용히 가족 목록으로 동작한다 —
제품이 `buildMetadata`에 레지스트리를 빠뜨리면 페이지는 타밀어로 그려지면서
hreflang에는 타밀어가 없다고 말한다. 소비자 쪽 테스트가 잡아야 한다.

**재검토 시점.** 세 번째 제품이 가족 밖 언어를 요구하면 — 그때는 목록이
아니라 등록 방식을 다시 본다.

---

## D-017 — 국기는 site-kit 데이터, 아이콘 세트 밖 (2026-09-02)

**결정.** 로케일 피커의 국기 14개는 `@devslab/site-kit`가 `src/core/flags.mjs`로
소유한다(flag-icons 7.5.0에서 벤더링, MIT). `dds-icons`에는 넣지 않는다.
`LocaleMenu`는 `variant="flag"`를 얻고 기본값 `select`는 무변경이다.

**근거.** D-013의 아이콘 계약(`check-icons.mjs`)은 색 리터럴 금지·`currentColor`
스트로크 필수를 기계적으로 강제한다. 다색 채움인 국기는 그 계약을 만족할 수 없고,
계약을 느슨하게 하면 아이콘 세트가 아이콘 세트이기를 그만둔다. 로케일 목록을
소유한 패키지가 그 목록의 국기도 소유하는 것이 데이터의 자리다.

**첫 소비자.** TraceLinq 랜딩(gettracelinq.app). 허브·devslab.kr·AskLinq
마케팅의 같은 14로케일 피커는 이후 갈아탈 수 있다.

## D-016 — 외부 디자인 시스템 참조 표기 제거 (2026-09-01)

**결정.** 공개 문서(README·스펙·백로그)에서 특정 외부 디자인 시스템을 참조
모델로 호명하는 표기를 전부 제거한다 (소유자 지시). 구조 설명은 DDS 자신의
토큰 이름(`palette.*` / `color.bg.*`)으로만 한다.

**근거.** 레포가 공개된 뒤(D-015) 타사 브랜드 호명은 포지셔닝·상표 관점에서
불필요한 부채다. 규칙 자체(3층 컬러, 알파 스케일, 시맨틱 전용 소비)는 변경
없음 — 표기만 바뀐다.

**적용.** 앞으로 문서에 외부 디자인 시스템 이름을 참조 크레딧으로 추가하지
않는다.

## D-015 — DDS 배포 패키지는 공개 npm + source-available (2026-08-31)

**결정.** `dds-tokens`, `dds-css`, `dds-icons`, `dds-solid`, `site-kit`은 공개
npm의 `@devslab/*`로 lockstep 배포한다. 설치·컴파일·제품 번들은 허용하지만
패키지 수정·재배포·재판매·경쟁 디자인 시스템 제작은 금지하는 DevsLab
Source-Available License 1.0을 적용한다. 이는 OSI 오픈소스가 아니다.

`compatibility-canary`는 내부 검증 애플리케이션이므로 계속 private·미배포다.
릴리스는 npm provenance와 `NPM_TOKEN`을 사용한다. 이 결정은 D-014의 비공개
GitHub Packages 배포 결정을 대체한다.

**개정 (2026-11-18).** 릴리스 인증은 npm trusted publishing(GitHub OIDC)만
사용하고, 워크플로에서 `NPM_TOKEN`을 뺐다. 토큰이 함께 있으면 npm은 Trusted
Publisher가 없는 패키지에서 조용히 토큰으로 배포한다. 0.35.1에서 6개
패키지(dds-react·dds-svelte·dds-table-react·dds-table-solid·dds-table-vue·
dds-vue)가 그렇게 개인 계정으로 나갔고 릴리스는 초록이었다. 12개 모두에 같은
Trusted Publisher(`devslab-kr/dds`, `release.yml`, environment 없음)를 등록한
뒤 토큰을 제거했으므로, 이제 등록이 빠진 패키지는 배포가 실패한다.
`tests/foundation-contracts.test.mjs`가 워크플로에 토큰이 없음을 고정한다.

**근거.** 소비와 검증은 공개적으로 단순화하면서, DDS 자체와 브랜드 자산의
변형·재상품화를 허용하지 않는다.

## D-014 — JavaScript 패키지 스코프는 공개 여부로 구분 (2026-08-29)

**과거 결정(대체됨).** npmjs에 공개하는 JavaScript 패키지는 `@devslab/*`, 사내에서만
사용하는 restricted 패키지는 GitHub Packages의 별도 private scope를 사용한다.
DDS의 다섯 패키지와 Site Kit은 당시 내부 공통 인프라로 분류했으며,
최초 발행 뒤 GitHub 패키지 가시성을 Private에서 Internal로 변경한다.

**인증.** 릴리스는 저장소가 자동 발급하는 `GITHUB_TOKEN`과
`packages: write`를 사용한다. 소비 서비스 CI와 개발자 PAT에는
`read:packages`만 부여한다. npmjs용 `NPM_TOKEN`은 공개 `@devslab/*`
릴리스에만 사용하며 이 저장소의 내부 패키지 릴리스에는 사용하지 않는다.

**근거.** 공개 SDK와 내부 UI 인프라의 배포·권한 경계를 패키지 이름만으로
식별할 수 있고, 내부 패키지를 npmjs 공개 릴리스와 혼동하지 않게 한다.

**상태.** D-015로 대체됨.

## D-013 — dds-icons: 세트는 둘, 컴포넌트는 아직 없음 (2026-08-15)

**결정.** `@devslab/dds-icons` 를 만들면서 세 가지를 정한다.

1. **스트로크는 1.6(코어) / 1.8(site)** — 스펙 §3.7 의 "1.5px" 는 에셋이
   존재하기 전에 쓴 숫자다. 실제로 그려진 세트는 1.6 이고, AskLinq 위젯이
   그 값으로 이미 프로덕션에 나가 있다. devslab.kr 전용 `site-` 7종은
   32–40px 로 크게 쓰이므로 1.8 로 그려졌다. 스펙을 에셋에 맞춰 개정한다.
2. **이름은 바꾸지 않는다** — 코어 22종의 이름은 AskLinq 위젯의 카드
   아이콘 키와 1:1 이다. 더 예쁜 이름으로 정리하는 순간 라이브 카드가
   깨진다. `site-` 접두는 이름의 일부이고, 폴더(`svg/site/`)는 정리용이다.
3. **프레임워크 컴포넌트는 생성하지 않는다** — 스펙 §2("프레임워크별
   패키지는 그 프레임워크 제품이 실제로 존재할 때만")를 아이콘에도 그대로
   적용한다. 출하 형태는 SVG 파일 + 스프라이트 + path 데이터 맵
   (`icons.js`/`.d.ts`) 셋이고, 이 셋이면 웹·SSR·RN·위젯이 각자 만들 수
   있다.

**근거.** 아이콘 세트가 썩는 방식은 정해져 있다 — 어디선가 다른 그리드의
아이콘이 하나 들어오고, 누가 `stroke="#71717a"` 를 박고, 이름이 갈라진다.
그래서 규약을 문서가 아니라 `scripts/check-icons.mjs` 에 넣었다(24 그리드,
`currentColor`, 라운드 캡, 세트별 스트로크, 색 리터럴 금지, body 안
stroke/fill 오버라이드 금지, kebab 이름, dist 드리프트).

**트레이드오프.** 스트로크가 두 값이라 "단일 세트"가 아니다 — 대신 site
세트는 폴더·접두·문서에서 분리돼 있고, 검사기가 코어에 1.8 이 섞이는 것을
막는다. 컴포넌트를 안 만들었으므로 소비자마다 4–5줄짜리 렌더 헬퍼를
직접 쓴다(그 헬퍼가 두 번째로 복사되는 순간이 승격 신호다).

**재검토 시점.** 첫 React 또는 RN 소비자가 생길 때 (그때 codegen 추가).

## D-012 — 멀티브랜드는 규약만 출하한다: 매핑 CSS 는 제품이 소유 (2026-08-15)

**결정.** D-010("브랜드 색은 제품 소유")의 CSS 구현 방식을 확정한다.
업스트림 시안이 제안한 두 안 중 **(b)** 를 택한다:

- (a) dds-tokens 가 제품별 브랜드 JSON 을 받아 `brands.css` 를 **빌드
  산출물로 생성** — 반려.
- **(b) 제품이 자기 매핑 CSS 를 소유하고, dds 는 `data-brand` 어트리뷰트
  규약과 "덮어도 되는 여섯 토큰"의 목록만 문서화 — 채택.**

규약: `[data-brand="<product>"]` 아래에서 `bg.brand` · `bg.brand-hover` ·
`bg.brand-subtle` · `text.on-brand` · `text.brand` · `border.focus` 여섯
개만 재매핑한다. `data-theme` 과 조합 가능하고, 다크에서 달라지는 것만
추가로 덮는다. 스펙 §3.1 에 규약·표·예제 스니펫을 실었다.

**근거.** (a) 를 택하면 색 값의 소유권이 DDS 로 넘어온다 — 제품이 브랜드
색을 바꿀 때마다 dds 릴리스가 필요하고, 제품 수만큼 dds 가 제품을 알아야
한다. D-010 이 정한 건 그 반대다. 게다가 AskLinq 는 이미
`apps/api/src/dds/brand.ts` 라는 자기 브랜드 파일을 갖고 있고, BookLinq 는
`app.css` 에 갖고 있다 — (b) 는 이미 있는 사실을 규약으로 승인하는 것이고,
(a) 는 그것을 걷어와 새 파이프라인을 만드는 것이다.

**트레이드오프.** 제품 브랜드 값의 단일 목록이 어디에도 없다(각 제품
레포에 흩어진다). 제품이 여섯 토큰 밖을 덮어도 dds 가 기계적으로 막을 수
없다 — 문서상의 계약이다. 대신 `dds-icons`·`dds-css` 는 제품을 하나도
모른 채로 남는다.

**재검토 시점.** 세 번째 제품이 브랜드 색을 정의할 때 (D-010 과 같은
시점 — 그때 제품 브랜드 레지스트리 승격 여부를 판단).

## D-011 — 반전 면은 시맨틱 페어(`bg.inverse` / `text.on-inverse`)로 (2026-08-15)

**결정.** 툴팁처럼 페이지와 반전되는 면을 위해 시맨틱 토큰 두 개를 추가한다:
`color.bg.inverse` (라이트 `zinc.900` / 다크 `zinc.50`), `color.text.on-inverse`
(라이트 `zinc.50` / 다크 `zinc.950`). D-006이 danger 채움 면을 위해
`text.on-status`를 추가한 것과 같은 이유·같은 모양이다.

**근거.** 업스트림 시안의 툴팁은 `--dds-color-text-primary`를 **배경**으로,
`--dds-color-bg-default`를 **글자색**으로 썼다. 두 테마 모두에서 결과는
맞지만(반전이 자동으로 따라온다) 이름이 거짓말을 한다 — "텍스트 토큰을
배경에 쓴다"가 한 번 허용되면 다음 컴포넌트는 아무 토큰이나 아무 자리에
쓴다. 시맨틱 레이어의 값어치는 이름이 쓰임을 말한다는 것 하나다.

**트레이드오프.** 토큰 2개 증가(그리고 두 테마 매핑·문서 표·프리뷰 스와치
동반 갱신). 대신 컴포넌트 CSS는 `bg-inverse` 하나만 보면 되고, 나중에
반전 면이 더 생겨도(스낵바·코치마크) 같은 페어를 쓴다.

**재검토 시점.** 반전 면에 보더·그림자가 필요해질 때 (그때
`border.inverse`를 추가할지 판단).

## D-010 — DDS는 멀티 브랜드: 브랜드 색은 제품 소유 (2026-08-13)

**결정.** cyan은 데브스랩 **코퍼레이트** 브랜드다(devslab.kr·dds 쇼케이스·
회사 표면). 제품은 자기 브랜드 색을 소유한다 — AskLinq는 teal(제품 레포
`brand.ts`가 명명), 이후 제품도 동일. DDS가 공급하는 것은 뉴트럴·상태색·
타이포·간격·규칙·구조이고, on-brand 규칙은 색이 무엇이든 모든 채워진
브랜드 면에 적용된다. 스펙 3.1의 "AskLinq teal은 잠정값 → cyan 수렴"
문구는 폐기(개정 완료).

**근거.** P1-3이 스펙 문구대로 AskLinq를 cyan으로 수렴시키자 소유자가
즉시 반려했다: "홈페이지랑 같은 색상으로 한거는 좀 아닌거같은데" — 제품이
회사 사이트와 같은 색이면 제품 정체성이 없다. 멀티 브랜드는 표준적인
DS 구조이기도 하다(코어 시스템 + 제품별 브랜드 토큰).

**트레이드오프.** "모든 시각 값은 토큰에서"의 브랜드 색 예외가 제품
레포마다 하나씩 생긴다 — 대신 각 제품의 `brand.ts` 한 곳으로 제한되고,
그 파일이 곧 제품 브랜드 토큰이다. 제품 수가 늘어 관리가 필요해지면
DDS에 제품 브랜드 레지스트리(테마 파일)를 승격 검토.

**재검토 시점.** 세 번째 제품이 브랜드 색을 정의할 때 (그때 레지스트리
승격 여부 판단).

## D-009 — 미발행 기간의 소비 방식: vendored 사본 (2026-08-13)

**상태.** D-044로 대체됨 (2026-11-03) — 발행이 결정·실행됐고(공개 npm) 첫
소비자 devslab.kr이 사본을 지우고 의존성으로 전환했다(jlc488/devlab.kr#114).
아래는 기록용으로 남긴다.

**결정.** 패키지 발행(공개 여부·레지스트리)이 결정되기 전까지, 소비자는
`dds-tokens` 빌드 산출물의 **커밋된 사본**을 든다. 첫 소비자 devslab.kr:
`src/styles/dds/{tokens.css,preset.cjs,palette.json}` + 동기화 스크립트
(`scripts/sync-dds-tokens.mjs`) — 토큰 변경 후 스크립트 실행 → diff 리뷰 →
커밋.

**근거.** devslab.kr은 Cloudflare Workers Build가 GitHub repo만 보고
빌드한다 — file: 의존은 CI에서 죽고, GitHub Packages 소비는 빌드 환경에
토큰 시크릿을 요구한다. 발행 방식이 미해결 오너 질문인 상태에서 그 결정을
소비 시작의 전제로 만들지 않는다.

**트레이드오프.** 사본은 손동기화라 드리프트 가능 — 산출물 헤더의 "do not
edit" + diff 리뷰가 방어선. 소비자가 늘면 사본도 늘어난다.

**재검토 시점.** 발행이 결정되는 즉시 — 소비자들은 사본을 지우고 의존성으로
전환한다 (스크립트가 그 목록의 역할).

## D-008 — Storybook은 html-vite, React 비의존 (2026-08-13)

**결정.** Storybook(v10)을 `@storybook/html-vite` 프레임워크로 도입한다.
스토리는 dds-css 클래스 마크업(HTML 문자열/DOM 노드)이고, Foundations
스토리는 생성된 `tokens.js`를 임포트해 렌더한다. 테마는 툴바 스위치가
`data-theme`을 바꾸는 것으로 — 소비자 앱과 같은 메커니즘.

**근거.** 스펙 §2 "코어는 CSS, 프레임워크는 소비자" — React 프레임워크로
스토리를 쓰면 쇼케이스가 곧 React 바인딩이 되어 규칙을 스스로 어긴다.
tokens.js에서 렌더하면 Foundations 문서가 산출물과 어긋날 수 없다.

**트레이드오프.** args 컨트롤이 React 대비 수동(render 함수 직접 작성).
docgen 자동화 없음 — 컴포넌트 계약 문서는 `docs/components.md`가 정본.

**재검토 시점.** dds에 React 바인딩 패키지가 실제로 생기면 (그때도 코어
스토리는 html 유지).

## D-007 — dds-css 컴포넌트 규약 (2026-08-13)

**결정.** ① 클래스 네임스페이스 `dds-` (BEM 변형: `.dds-btn--primary`,
요소: `.dds-field__label`). ② 상태 훅은 스타일 전용 클래스가 아니라 **의미
있는 속성**: loading은 `aria-busy="true"`, 에러는 `aria-invalid="true"`(클래스
`--error`도 지원), disabled는 `[disabled]`. ③ 컨트롤 높이(32/40/48)는 간격
스케일 변수에서, 텍스트는 타이포 세트 변수에서 가져온다 — px 리터럴은
보더/아웃라인 두께(1–2px)와 글리프 지오메트리(6px 도트), 레이아웃 기본값
(다이얼로그 max-width)에만 허용. ④ 하드코딩 금지는 리뷰가 아니라 CI가
강제한다 (`check-css.mjs`: hex·rgb·hsl·oklch·color()·color-mix·!important 금지
+ 번들 신선도 검사).

**근거.** ② 상태를 aria 속성에 걸면 접근성이 옵션이 아니라 스타일이 나오는
조건이 된다 — 마크업이 AT에 거짓말하면 스타일도 깨져 보이므로 자기 교정된다.
④ "같은 클래스 중복 정의·하드코딩" 계열 사고(asklinq `.empty`/`.badge` 등
7회)는 전부 리뷰가 놓친 것 — 기계 검사만 재발을 막았다.

**트레이드오프.** color-mix까지 금지라 옅은 브랜드 틴트는 시맨틱 토큰
추가로만 가능(그게 의도 — 믹싱 비율은 컴포넌트가 아니라 토큰의 결정).

**재검토 시점.** 컴포넌트가 정당한 계산 색을 필요로 하는 사례가 쌓이면
(그때도 토큰 레이어에 계산을 올린다).

## D-006 — `color.text.on-status` 시맨틱 토큰 추가 (2026-08-13)

**결정.** 상태색 채움 면 위 텍스트용 시맨틱 토큰 `color.text.on-status`
(라이트 `white`, 다크 `zinc.950`)를 추가한다. 첫 소비자는 danger 버튼.

**근거.** preview 프로토타입은 danger 버튼 텍스트를 테마별로 하드코딩했다
(`.panel--light … #ffffff` / `.panel--dark … #09090b`) — dds-css는 하드코딩이
금지라 이 값의 자리가 토큰에 필요했다. `on-brand`와 별개인 이유: brand(cyan)는
두 테마 모두 어두운 텍스트가 정답이지만, 상태 채움 면은 라이트에서 진한색
(red.700 위 흰색 6.4:1), 다크에서 밝은색(red.400 위 zinc.950 약 8:1)이라
매핑이 갈린다.

**트레이드오프.** "채움 상태 면"이 danger 하나뿐인 지금은 토큰 하나가
과해 보일 수 있음 — 그러나 대안(bg.default 재사용)은 우연히 값이 같은
것이지 의미가 아니다.

**재검토 시점.** success/warning 채움 버튼이 생겨 상태별로 갈려야 하면
`on-danger` 등으로 분화.

## D-005 — Style Dictionary는 해석 엔진, 렌더링은 자체 포매터 (2026-08-13)

**결정.** Style Dictionary v4는 토큰 그래프 파싱과 `{palette.*}` 참조 해석에
쓰고, 산출물 렌더링은 `build.mjs`의 명시적 포매터가 담당한다. 소스에 이
파이프라인이 모르는 `$type`이 나타나면 조용히 건너뛰지 않고 **빌드가
실패**한다.

**근거.** 우리 토큰에는 SD 내장 변환이 그대로 못 다루는 형태가 있다
(`shadow`가 web/iOS/Android 3플랫폼 값을 한 토큰에 담음, `typography` 컴포지트,
숫자 dimension). 내장 변환 이름에 의존하면 SD 마이너 버전마다 검증할 표면이
늘어난다 — 해석은 SD, 렌더는 우리 것이면 모든 `$type`의 출력 형태가 리뷰
가능한 코드로 남는다.

**트레이드오프.** SD의 outputReferences 같은 편의 기능을 포기. 토큰 종류가
늘 때마다 포매터를 손봐야 하지만, 그게 곧 "새 토큰 종류는 의식적 결정"이라는
스펙 §3.2의 태도와 일치한다.

**재검토 시점.** SD v5의 DTCG 지원이 우리 컴포지트를 네이티브로 다루게 되면.

## D-004 — Tailwind: 색 이름은 시맨틱 경로 유지, spacing은 기본 그리드 위임 (2026-08-13)

**결정.** ① Tailwind 색 이름은 시맨틱 경로에서 `color`만 뗀 형태
(`--color-bg-brand` → `bg-bg-brand`, `--color-text-primary` → `text-text-primary`).
② spacing 스케일은 오버라이드하지 않는다 — Tailwind 기본 0.25rem 그리드가
DDS 4px 스케일(`space.0–64`)과 정확히 일치한다 (`p-1`=4px … `p-16`=64px).

**근거.** 스펙 §2의 예시(`bg-brand`, `text-primary`)처럼 역할을 떼면
`color.bg.brand`(cyan.500)와 `color.text.brand`(cyan.700)가 같은 이름 "brand"로
충돌한다 — Tailwind 색 네임스페이스는 평평해서 역할별 다른 값을 표현할 수
없다. `bg-bg-brand`는 못생겼지만 무손실·기계적이고, 어떤 유틸리티와도 조합
가능하다. spacing을 `--spacing-8: 8px`식으로 덮으면 기본 Tailwind의 `p-8`(2rem)과
의미가 달라져 모든 Tailwind 경험자를 배신한다 — 기본 그리드가 이미 우리
스케일이므로 덮을 이유가 없다.

**트레이드오프.** 스펙 §2 예시 표기와 실제 클래스명이 다르다(문서로 해소).
DDS 스케일 밖 값(`p-7`=28px 등)도 Tailwind에서 열려 있다 — 스케일 준수는
린트/리뷰 몫.

**재검토 시점.** Tailwind가 네임스페이스드 색을 지원하거나, `bg-bg-*` 표기에
대한 소비자 불만이 실제로 쌓이면.

## D-003 — 다크는 `[data-theme="dark"]` 셀렉터, 팔레트는 CSS 미출하 (2026-08-13)

**결정.** ① `tokens.css`의 다크 블록 셀렉터는 `[data-theme="dark"]`
(`:root[data-theme="dark"]`가 아님). ② `prefers-color-scheme` 미디어 쿼리는
내보내지 않는다. ③ 원시 팔레트(`palette.*`)는 CSS 변수로 내보내지 않는다.
④ 각 테마 블록에 `color-scheme`을 함께 선언한다.

**근거.** ① 루트 한정이 아니면 서브트리 테마 고정이 공짜다 — preview의
트윈 패널, 테마 고정 임베드(asklinq 위젯의 오너 오버라이드와 동형)가 같은
파일로 된다. ② 자동 추종 여부는 제품 결정이다(devslab.kr은 토글+localStorage,
asklinq 위젯은 호스트 명도 감지) — 토큰 레이어가 정책을 정하면 소비자가
`!important`로 싸우게 된다. ③ 스펙 §3.1 "컴포넌트는 시맨틱만" 규칙을 배포물
차원에서 강제 — CSS에 없는 변수는 참조할 수 없다. ④ 폼 컨트롤·스크롤바가
테마를 따라오게 하는 표준 신호.

**트레이드오프.** 팔레트가 필요한 정당한 매핑 정의 코드는 `tokens.ts`를
써야 한다. 자동 다크 추종을 원하는 소비자는 자기 쪽에서 클래스를 얹어야 한다.

**재검토 시점.** 팔레트 CSS 변수가 필요한 실소비자가 나타나면 (그때도 별도
opt-in 파일로).

**개정 (2026-08-13, P1-2).** 라이트 블록 셀렉터를 `:root, [data-theme="light"]`로
확장 — 다크 루트 안에서 서브트리를 라이트로 되고정할 수 있어야 트윈 패널이
루트 토글과 무관하게 성립한다. 중첩은 요소가 자기 `data-theme` 값 하나만
매칭하므로 순서·특이도 충돌이 없다.

## D-002 — CSS 산출물은 px, tokens.ts는 단위 없는 숫자 (2026-08-13)

**결정.** `tokens.css`·Tailwind 산출물의 치수(타이포 크기/행간, spacing,
radius)는 px로 내보낸다. `tokens.ts`는 단위 없는 원시 숫자를 유지한다
(웹 px, RN pt — 스펙 §3.2 "숫자가 같으므로 표는 하나다").

**근거.** 스펙의 rem 언급은 "1rem = 16px 루트 기준 환산"의 표기이지 소비
계약이 아니다. px는 preview·devslab.kr·asklinq 위젯의 실사용과 일치하고,
rem 출력은 호스트 페이지가 루트 폰트 크기를 바꾸는 임베드 환경(asklinq
위젯이 정확히 이 환경)에서 토큰 값이 호스트에 휘둘리는 문제를 만든다.

**트레이드오프.** 사용자 폰트 크기 설정(브라우저 루트 확대)에 타이포가
비례하지 않는다 — 접근성 확대는 페이지 줌이 담당(모던 브라우저 기본).

**재검토 시점.** rem 기반 반응형 타이포가 실제 요구되는 제품 표면이 생기면
(그때 rem 산출물을 *추가*한다 — px를 바꾸지 않는다).

## D-001 — 토큰 소스는 레포 루트 `tokens/` 유지 (2026-08-13)

**결정.** `packages/dds-tokens`를 만들되 토큰 JSON 소스는 레포 루트
`tokens/`에 남긴다. 패키지는 빌드 파이프라인과 산출물만 소유한다.

**근거.** CLAUDE.md의 진실의 원천 목록(문서 §번호 ↔ `tokens/*.json` ↔
preview)이 전부 루트 기준으로 서로를 참조하고, 문서·토큰 동기화 규칙("한쪽을
고치면 다른 쪽도")의 대상들이 한 눈에 나란히 있어야 지켜진다. 패키지 안으로
옮기면 "토큰 수정은 main 직접 푸시 허용" 규칙(CLAUDE.md)과 "패키지 구조 변경은
PR" 규칙이 같은 디렉토리에서 충돌한다.

**트레이드오프.** 패키지가 `../../tokens`를 읽는 비관례적 상대 경로 —
`files: ["dist"]`라 배포물에는 영향 없음.

**재검토 시점.** 토큰 소스만 따로 버저닝할 필요가 생기면 (지금은 lockstep이라
없음).


## Vue 실사용 컴포넌트 패키지 승격 (2026-10-22)

**결정.** 사용자 요청과 EDS Desktop의 Button·Icon·검색 13곳·날짜 5곳을 기준으로 `@devslab/dds-vue`를 제공한다. 토큰/CSS 코어는 그대로 공통으로 두고 달력 동작은 Ark UI Vue, 소비자 연결은 Vue의 v-model·이벤트·ref로 구현한다. React 브리지를 유지하지 않는다.

**범위.** 첫 버전은 현재 사용하는 네 컴포넌트와 날짜 검증만 제공한다. React/Solid 전체 패리티를 선행 구현하지 않으며 실제 필요마다 확장한다. 달력 CSS는 React/Solid에서 동일하므로 dds-css로 승격한다. EDS 전용 테마와 레이아웃, 서버 계약은 소비자에 남긴다. 기존 lockstep Changesets·CI·배포 검증에 포함한다.

**Tradeoff.** A new maintained Vue adapter is justified by the concrete EDS consumer and explicit request. The initial release stays small. The subsequent explicit request extends the existing component inventory proactively; differences remain documented instead of promising identical framework APIs. No product palette changes are included.

## Vue 컴포넌트 목록 확장과 독립 테이블 (2026-10-22)

사용자 요청으로 기존 React/Solid 입력·선택·날짜·탭·오버레이·셸·비동기 헬퍼를 Vue에 선제 제공한다. Vue의 v-model/슬롯과 Ark Vue 동작을 사용하고 시각 표현은 기존 DDS CSS/토큰을 공유한다. 선택 목록 가상화와 일부 메시지 객체 API는 아직 동일하지 않으며 패키지 가이드에 명시한다.

`@devslab/dds-table-vue`는 React와 같은 AG Grid Community 36.2.0을 사용한다. Solid의 TanStack 구현은 유지한다. 그리드는 별도 패키지이므로 기본 Input 상세 경로에 AG Grid나 다른 프레임워크 런타임이 들어오지 않는다. SSR은 placeholder 후 마운트한다. 실제 브라우저의 정렬·필터·열 크기·선택, 접근성, 패킹한 새 Vue 소비자 타입 검사를 릴리스 게이트에 포함한다.

**English.** Explicitly requested proactive Vue inventory extension, with native Vue model/slot conventions and documented remaining differences. AG Grid Community lives in a separate Vue table package; existing Solid TanStack remains unchanged. Shared tokens and product palettes are not modified. All eleven packages use the fixed release train.
