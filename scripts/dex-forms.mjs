// 도감에 기본 모습과 따로 넣는 모습 (리전폼과, 야생·진화에서 갈라지는 모습) — build-dex·evolutions·learn-methods·battle·sprites 공용
// 키 = PokeAPI pokemon identifier (이 게임의 포켓몬 id). 도감 번호는 기본 모습과 같음
// - area: 그 지방의 모습 (지방 key 앞부분). 그 지방의 지역도감에는 기본 모습 대신 이 모습이 나옴
// - ko: 표시 이름. 알로라·가라르의 모습은 "알로라 ○○"·"가라르 ○○", 그 밖은 "이름 (모습)"
// - pmd·sd: 도트 저장소의 폼 이름 (PMD Sprite Collab 하위 폴더, Pokémon Showdown 파일 이름 뒷부분). pmd 가 '' 이면 기본 모습과 생김새가 같아 기본 도트를 같이 씀
// - partner: 레츠고의 파트너 포켓몬. 알을 만들지 못하고 진화하지 않음
// 메가진화처럼 전투 중에만 바뀌는 모습은 forms.json (build-forms.mjs)
const ALOLA = {
  rattata: '꼬렛', raticate: '레트라', raichu: '라이츄', sandshrew: '모래두지', sandslash: '고지', vulpix: '식스테일', ninetales: '나인테일',
  diglett: '디그다', dugtrio: '닥트리오', meowth: '나옹', persian: '페르시온', geodude: '꼬마돌', graveler: '데구리', golem: '딱구리',
  grimer: '질퍽이', muk: '질뻐기', exeggutor: '나시', marowak: '텅구리',
}
const GALAR = {
  meowth: '나옹', ponyta: '포니타', rapidash: '날쌩마', slowpoke: '야돈', slowbro: '야도란', slowking: '야도킹', farfetchd: '파오리', weezing: '또도가스', 'mr-mime': '마임맨',
  articuno: '프리져', zapdos: '썬더', moltres: '파이어', corsola: '코산호', zigzagoon: '지그제구리', linoone: '직구리', darumaka: '달막화', 'darmanitan-galar-standard': '불비달마', yamask: '데스마스', stunfisk: '메더',
}
export const DEX_FORMS = {
  ...Object.fromEntries(Object.entries(ALOLA).map(([id, ko]) => [`${id}-alola`, { ko: `알로라 ${ko}`, area: 'alola', pmd: 'Alola', sd: 'alola' }])),
  ...Object.fromEntries(Object.entries(GALAR).map(([id, ko]) => [id.includes('-galar') ? id : `${id}-galar`, { ko: `가라르 ${ko}`, area: 'galar', pmd: 'Galar', sd: 'galar' }])),
  // 춤추새: 섬마다 다른 꿀을 빨아 모습이 바뀜 (기본 = 이글이글스타일)
  'oricorio-pom-pom': { ko: '춤추새 (파칙파칙스타일)', pmd: 'Pom_Pom', sd: 'pompom' },
  'oricorio-pau': { ko: '춤추새 (훌라훌라스타일)', pmd: 'Pa_U', sd: 'pau' },
  'oricorio-sensu': { ko: '춤추새 (하늘하늘스타일)', pmd: 'Sensu', sd: 'sensu' },
  'lycanroc-midnight': { ko: '루가루암 (한밤중의 모습)', pmd: 'Midnight', sd: 'midnight' },
  // 울트라썬·울트라문부터. 저녁(낮이 끝나기 직전)에 진화
  'lycanroc-dusk': { ko: '루가루암 (황혼의 모습)', pmd: 'Dusk', sd: 'dusk' },
  // 소드·실드: 성격에 따라 갈라지는 스트린더, 족자에 따라 갈라지는 우라오스
  'toxtricity-low-key': { ko: '스트린더 (로우한 모습)', pmd: 'Low_Key', sd: 'lowkey' },
  'urshifu-rapid-strike': { ko: '우라오스 (연격의 태세)', pmd: 'Rapid_Strike', sd: 'rapidstrike' },
  // 레츠고! 피카츄·레츠고! 이브이의 파트너: 능력치가 더 높고 파트너 기술을 배움
  'pikachu-starter': { ko: '파트너 피카츄', pmd: '', sd: 'starter', partner: true },
  'eevee-starter': { ko: '파트너 이브이', pmd: '', sd: 'starter', partner: true },
}
/** 도감에 넣는 포켓몬인지 (기본 모습 또는 위의 모습). p = pokemon.csv 의 한 줄 */
export const inDex = (p) => p.is_default === '1' || p.identifier in DEX_FORMS
