import bag1 from './bag1.json';
import bag2 from './bag2.json';
import bag3 from './bag3.json';
import bag4 from './bag4.json';

export interface BagSeed {
  category: string;
  name: string;
  qty?: string;
  memo?: string;
  /** 같은 물품이면 목록이 달라도 key가 같음 → 체크 상태를 함께 씀 */
  key: string;
}
export interface BagTip { title: string; points: string[] }
export interface BagList {
  id: number;
  label: string;
  desc: string;
  items: BagSeed[];
  tipsNote: string;
  tips: BagTip[];
  source: { label: string; url: string };
}

/** 원문의 용도·꿀팁을 요약한 것 */
const TIPS_1: BagTip[] = [
  { title: '일회용 안심패드', points: ['수술 후 엉덩이 밑 패드는 보통 병원에서 갈아줘서 따로 챙기지 않아도 돼요.', '조리원에서는 움직일 수 있어 안심팬티나 생리대로 충분해요.'] },
  { title: '타이레놀', points: [
    '통증에 민감하면 상비약으로 챙기면 좋아요. 병원에서는 진통제로 버틸 만해도 조리원에서 수술 통증이 이어질 수 있어요.',
    '첫 수유 후 훗배앓이가 바로 올 수 있고, 글쓴이는 마취가 풀린 직후가 가장 아팠대요.',
    '무통주사나 페인부스터를 쓰고 있어도 참지 말고 병동 간호사에게 말하세요. 진통제는 보통 8시간 간격으로 맞을 수 있었대요. (병원마다 달라요)',
  ] },
  { title: '모유저장팩', points: [
    '초유만 먹일 계획이면 10장 정도만 준비하고, 필요할 때 더 사면 돼요. 글쓴이도 딱 10장 썼대요.',
    '모유 수유 예정이면 최소 20장은 넉넉히 챙기세요.',
    '첫 유축 때는 양이 적어 큰 용량은 필요 없어요. 50ml 5장, 100ml 5장 정도면 돼요.',
    '모유저장통을 주는 조리원이 많으니 먼저 확인하세요.',
  ] },
  { title: '유축깔대기', points: [
    '사이즈는 유두 지름 + 2~3mm 여유로 고르세요.',
    '병원마다 유축기 회사가 다르니 맞는 제품인지 확인하세요.',
    '유축기는 대부분 병원·조리원에 있지만 깔대기는 보통 각자 준비해요. 병원에서도 팔지만 미리 사는 편이 더 저렴해요.',
  ] },
  { title: '양배추팩', points: ['가슴팩으로 많이 쓰지만 물이 많이 흘러서, 글쓴이는 아이스팩이 가장 나았대요.', '수유 전에는 온찜질, 수유 후에는 냉찜질로 젖몸살을 풀어주세요.'] },
  { title: '라놀린크림', points: [
    '유축 후 예민해진 유륜에 발라요. 글쓴이는 비판텐보다 라놀린크림을 추천해요.',
    '조리원에서 단유할 예정이고 유륜에만 바르면 10ml로 충분해요.',
    '집에 와서 아기 태열·침독 보습에도 쓸 거면 40ml가 좋아요.',
  ] },
  { title: '가슴마사지', points: [
    '보통 분만 3일 뒤부터 젖몸살이 시작돼요. 2일차에 괜찮아도 미리 예약해 두세요.',
    '제왕절개 후기: 수술 3일차 아침부터 붓기 시작해 저녁엔 돌처럼 단단해졌대요. 배보다 가슴이 더 아프고, 눌려서 잠을 못 잘 정도였대요.',
    '2~3시간마다 유축해도 숨이 좀 트이는 정도였고 풀리지는 않았대요. 붓는 느낌이 들면 참지 말고 마사지를 받으세요.',
  ] },
  { title: '아기바지', points: ['선택사항이에요. 바구니 카시트가 아닌 일반 유아 카시트를 쓰면 안전벨트를 채우기 위해 필요해요.'] },
];

const TIPS_2: BagTip[] = [
  { title: '입는 오버나이트', points: ['맘스안심팬티와 둘 다 챙길 필요는 없어요. 안심팬티는 발진 후기도 있어서, 글쓴이는 입는 오버나이트 위주로 준비했대요.', '안심팬티 대신 큰 사이즈로 준비하면 돼요.'] },
  { title: '흉터관리템 (제왕절개)', points: ['병원에 사용할 수 있는지 먼저 확인하세요.', '미리 알아보면 더 저렴하게 살 수 있어요.'] },
  { title: '가습기·립밤 (겨울 산모)', points: ['난방하는 병실이나 조리원은 생각보다 건조할 수 있어서, 겨울 출산이라면 챙기는 걸 추천해요.'] },
  { title: '임산부 레깅스', points: ['원피스형 조리원복만 입으면 추울 수 있어요. 안에 받쳐 입을 레깅스나 바지를 챙기세요.'] },
  { title: '겨울 퇴소용 겉싸개', points: ['겨울에 퇴소할 때 필요하지만 자주 쓰지는 않아요.', '병원이나 조리원에서 주는지 먼저 확인해 보세요.'] },
];

const TIPS_3: BagTip[] = [
  { title: '영상에 없지만 추가로 챙긴 것', points: ['타이레놀, 머리끈, 머리집게, 충전기, 멀티탭, 텀블러, 아기물티슈, 가위, 네임펜, 보호자 침구, 온습도계', '신분증, 바우처카드, 당뇨수첩, 인슐린'] },
  { title: '터블', points: ['텀블러를 세척할 때 쓰는 제품이에요.'] },
  { title: '물품별 용도', points: ['출산가방1과 같은 글쓴이예요. 타이레놀·모유저장팩·유축깔대기·라놀린크림 같은 물품의 용도는 출산가방1의 용도·꿀팁에서 볼 수 있어요.'] },
];

const TIPS_4: BagTip[] = [
  { title: '집에서 출발 전 최종 확인', points: ['병원 입원 준비물 안내 확인', '조리원 제공 물품 확인', '제왕절개 수술 전 금식 및 입원 안내 확인', '산후복대 착용 시점 확인', '아기 퇴원복 및 카시트 준비', '귀중품 및 결제수단 확인', '집에 돌아올 때 필요한 아기용품 확인'] },
  { title: '맘스안심팬티', points: ['둘째를 응급 제왕절개로 낳았을 때 아주 유용했대요. 넉넉하게 챙기는 걸 추천해요.'] },
  { title: '일회용 수건', points: ['남편과 같이 쓰고 바로 버릴 수 있게 일회용으로 준비했대요.'] },
  { title: '병원 준비물 저렴하게 사기', points: ['병원에서 가져오라는 준비물은 미리 사 가는 편이 저렴해요. 글쓴이는 할인할 때마다 조금씩 사뒀대요.'] },
  { title: '유축깔대기·초유저장팩·수유패드', points: ['제왕절개는 자연분만보다 입원 기간이 길어서 병원용 가방에 미리 챙겼대요.'] },
  { title: '양배추팩·붓기차', points: ['조리원에서 젖몸살에 대비한 양배추팩과 붓기를 위한 붓기차도 챙기면 좋아요.'] },
];

/**
 * 출산가방 목록. 새 목록은 bagN.json을 만들고 여기에 한 칸 추가하면 끝
 * (기존 가족에게도 메뉴를 열 때 자동으로 한 번 들어감)
 */
export const BAGS: BagList[] = [
  {
    id: 1, label: '출산가방1', desc: '병원·조리원 기본', items: bag1, tips: TIPS_1,
    tipsNote: '병원마다 제공되는 물품이 달라요. 입원안내문을 꼭 확인하세요. 아래는 글쓴이의 경험이라, 약과 통증은 의료진에게 물어보세요.',
    source: { label: 'ourwish.babe 출산가방 리스트', url: 'https://app.notion.com/p/3b46ee654c19809385d0fce1d42036e0' },
  },
  {
    id: 2, label: '출산가방2', desc: '겨울·제왕절개', items: bag2, tips: TIPS_2,
    tipsNote: '겨울에 제왕절개로 출산할 때 도움이 되는 내용이에요. 아래는 글쓴이의 경험이라, 제품 사용은 병원에 먼저 확인하세요.',
    source: { label: 'lucky7_home 인스타그램', url: 'https://www.instagram.com/p/Dfo86Z6kg_r/' },
  },
  {
    id: 3, label: '출산가방3', desc: '간호사·제왕절개', items: bag3, tips: TIPS_3,
    tipsNote: '아래는 글쓴이의 경험이에요. 병원과 조리원마다 제공 물품이 다르니 먼저 확인하고, 약과 통증은 의료진에게 물어보세요.',
    source: { label: 'ourwish.babe 인스타그램', url: 'https://www.instagram.com/reel/DcfpkrVTAvy/' },
  },
  {
    id: 4, label: '출산가방4', desc: '셋째맘·제왕절개', items: bag4, tips: TIPS_4,
    tipsNote: '아래는 글쓴이의 경험이에요. 병원과 조리원마다 제공 물품이 다르니 먼저 확인하고, 약과 통증은 의료진에게 물어보세요.',
    source: { label: 'hyo._ning 인스타그램', url: 'https://www.instagram.com/p/DeRL9vDiTqT/' },
  },
];

/** 처음 버전에서 저장된 물품은 목록 번호가 없음 = 1번 */
export const bagOf = (b: { bag?: number }) => b.bag ?? 1;
export const bagLabel = (id: number) => BAGS.find((x) => x.id === id)?.label || `출산가방${id}`;
/** 띄어쓰기·기호를 무시한 물품이름 비교용 */
export const nameKey = (s: string) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');

/** 합산에서 쓰는 분류: 가방마다 다른 분류를 네 가지로 정리 (직접 만든 분류는 그대로) */
const MERGED = ['병원용', '조리원용', '엄마용품 · 공통', '아기용품'];
const SEED_CATS = new Set(BAGS.flatMap((b) => b.items.map((i) => i.category)));
export function mergedCategory(c: string): string {
  if (!SEED_CATS.has(c)) return c;
  if (/아기|퇴원 시/.test(c)) return '아기용품';
  if (/조리원/.test(c)) return '조리원용';
  if (/병원/.test(c)) return '병원용';
  return '엄마용품 · 공통';
}
export const mergedOrder = (c: string) => (MERGED.includes(c) ? MERGED.indexOf(c) : MERGED.length);
