import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../App';
import { BAGS, bagLabel, BagList, bagOf, mergedCategory, mergedOrder, nameKey } from '../bags';
import { checkBag, remove, save, seedBags, useCollection } from '../data';
import { BagItem } from '../types';
import { matches, md } from '../util';
import { DeleteButton, Empty, Fab, Field, Icon, SearchBox, Seg, Sheet, useToast } from '../ui';

/** 화면의 한 줄. 합산에서는 겹치는 물품 여러 개가 한 줄이 됨 */
interface Line {
  id: string;
  rows: BagItem[];
  name: string;
  category: string;
  qty: string;
  memo: string;
  packed: boolean;
  buy: boolean;
  bags: number[];
}

type Filter = 'all' | 'left' | 'buy' | 'packed';
const FILTERS: { key: Filter; label: string; test: (b: Line) => boolean }[] = [
  { key: 'all', label: '전체', test: () => true },
  { key: 'left', label: '미수납', test: (b) => !b.packed },
  { key: 'buy', label: '구매필요', test: (b) => !!b.buy },
  { key: 'packed', label: '수납완료', test: (b) => !!b.packed },
];
const ADD_CAT = '__add__';
const LAST_BAG = 'cherry.bag';
const ALL = 0; // 합산
const TABS = [{ id: ALL, label: '합산' }, ...BAGS.map((b) => ({ id: b.id, label: `가방${b.id}` }))];

/** 이 폰에서 마지막으로 본 목록 */
function lastBag(): number {
  try {
    const v = localStorage.getItem(LAST_BAG);
    if (v !== null && TABS.some((t) => t.id === Number(v))) return Number(v);
  } catch {
    /* 무시 */
  }
  return ALL;
}

const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
/** '2개'와 '2장'처럼 숫자가 같으면 하나만 */
const mergeQty = (xs: string[]) => uniq(xs).filter((x, i, l) => l.findIndex((y) => y.replace(/[^0-9~]/g, '') === x.replace(/[^0-9~]/g, '')) === i).join(' / ');

/** 같은 key끼리 한 줄로. 이름·분류는 번호가 앞선 가방 것을 씀 */
function mergeRows(sorted: BagItem[]): Line[] {
  const groups = new Map<string, BagItem[]>();
  sorted.forEach((b) => {
    const k = b.key || b.id;
    groups.set(k, [...(groups.get(k) || []), b]);
  });
  return [...groups.values()].map((rows) => ({
    id: rows[0].id,
    rows,
    name: rows[0].name,
    category: mergedCategory(rows[0].category),
    qty: mergeQty(rows.map((r) => r.qty || '')),
    memo: uniq(rows.map((r) => r.memo || '')).join('\n'),
    packed: rows.some((r) => r.packed),
    buy: rows.some((r) => r.buy),
    bags: [...new Set(rows.map(bagOf))].sort(),
  }));
}

export default function Bag() {
  const { ready: storeReady } = useStore();
  const { rows: all, ready } = useCollection<BagItem>('bag');
  const [bagId, setBagId] = useState(lastBag);
  const toast = useToast();
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<BagItem | 'new' | null>(null);
  const [tips, setTips] = useState(false);
  const [seeding, setSeeding] = useState(true);
  const merged = bagId === ALL;
  const list = BAGS.find((b) => b.id === bagId);

  // 처음 여는 가족이면 기본 목록을 한 번만 넣음
  useEffect(() => {
    let alive = true;
    seedBags()
      .catch(() => alive && toast('기본 목록을 확인하지 못했어요. 인터넷 연결을 확인해 주세요.'))
      .finally(() => alive && setSeeding(false));
    return () => {
      alive = false;
    };
  }, [toast]);

  const lines = useMemo(() => {
    const sorted = [...all].sort((a, b) => bagOf(a) - bagOf(b) || (a.order ?? 9e15) - (b.order ?? 9e15) || (a.createdAt || 0) - (b.createdAt || 0));
    const mergedLines = mergeRows(sorted);
    if (merged) return mergedLines;
    const byRow = new Map(mergedLines.flatMap((l) => l.rows.map((r) => [r.id, l] as const)));
    return sorted.filter((b) => bagOf(b) === bagId).map((b): Line => {
      const l = byRow.get(b.id)!;
      return {
        ...l, id: b.id, rows: [b, ...l.rows.filter((r) => r.id !== b.id)],
        name: b.name, category: b.category, qty: b.qty || '', memo: b.memo || '', packed: b.packed, buy: b.buy,
        bags: l.bags.filter((n) => n !== bagId),
      };
    });
  }, [all, bagId, merged]);
  const cats = useMemo(() => {
    const cs = uniq(lines.map((l) => l.category));
    return merged ? cs.sort((a, b) => mergedOrder(a) - mergedOrder(b)) : cs;
  }, [lines, merged]);
  const shown = lines.filter((l) =>
    q ? matches({ name: l.rows.map((r) => r.name), category: l.category, qty: l.qty, memo: l.memo }, q) : FILTERS.find((f) => f.key === filter)!.test(l)
  );
  const packed = lines.filter((l) => l.packed).length;

  const pick = (id: number) => {
    setBagId(id);
    try {
      localStorage.setItem(LAST_BAG, String(id));
    } catch {
      /* 무시 */
    }
  };

  const toggle = (l: Line, key: 'packed' | 'buy') => {
    checkBag(l.rows, { [key]: !l[key] }).catch(() => toast('저장하지 못했어요. 다시 눌러 주세요.'));
  };

  return (
    <div className="page bag">
      <div className="title-row">
        <h1>출산가방</h1>
        <button type="button" className={'icon-btn push' + (searching ? ' accent' : '')} aria-label={searching ? '검색 닫기' : '물품 검색'} aria-expanded={searching} onClick={() => { setSearching(!searching); setQ(''); }}>
          <Icon name={searching ? 'x' : 'search'} />
        </button>
        <button type="button" className="btn-ghost bag-tip-btn" aria-haspopup="dialog" onClick={() => setTips(true)}>용도·꿀팁</button>
      </div>

      <div className="bag-tabs" role="tablist" aria-label="출산가방 목록">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === bagId} className={t.id === bagId ? 'on' : ''} onClick={() => pick(t.id)}>{t.label}</button>
        ))}
      </div>

      <div className="bag-sum">
        <div className="bag-sum-top">
          <span>{list ? list.desc : '가방 1~4를 겹치지 않게 모두 모았어요'}</span>
          <b>수납 {packed} / {lines.length}</b>
        </div>
        <div className="bag-bar"><span style={{ width: `${lines.length ? (packed / lines.length) * 100 : 0}%` }} /></div>
      </div>

      {searching && <SearchBox value={q} onChange={setQ} placeholder="물품·분류·메모 검색" />}
      {!q ? (
        <Seg small items={FILTERS.map((f) => ({ key: f.key, label: `${f.label} ${lines.filter(f.test).length}` }))} value={filter} onChange={setFilter} />
      ) : (
        <div className="hint">검색 결과 {shown.length}개</div>
      )}

      {ready && storeReady && !seeding && shown.length === 0 && (
        <Empty title={q ? '찾는 물품이 없어요' : '물품이 없어요'} body={q ? '다른 단어로 찾아보세요.' : undefined} />
      )}
      {cats.map((c) => {
        const group = shown.filter((l) => l.category === c);
        if (!group.length) return null;
        return (
          <section key={c} className="bag-group">
            <div className="bag-head">
              <h2>{c}</h2>
              <span>수납완료</span>
              <span>구매필요</span>
            </div>
            {group.map((l) => (
              <div key={l.id} className={'bag-row' + (l.packed ? ' packed' : '')}>
                <button type="button" className="bag-name" onClick={() => setEditing(l.rows[0])}>
                  <span className="bag-title">{l.name}{l.qty && <span className="muted small"> {l.qty}</span>}</span>
                  {l.memo && <span className="row-memo">{l.memo}</span>}
                  <span className="bag-meta">
                    {l.bags.length > 0 && <span className="bag-also">{merged ? `가방 ${l.bags.join('·')}` : `가방 ${l.bags.join('·')}에도 있어요`}</span>}
                    {l.rows[0].updatedBy && <span className="row-by">{l.rows[0].updatedBy} · {md(l.rows[0].updatedAt)}</span>}
                  </span>
                </button>
                <BagCheck on={l.packed} label={`${l.name} 수납완료`} onToggle={() => toggle(l, 'packed')} />
                <BagCheck on={l.buy} buy label={`${l.name} 구매필요`} onToggle={() => toggle(l, 'buy')} />
              </div>
            ))}
          </section>
        );
      })}

      <Fab label="물품 추가" onClick={() => setEditing('new')} />
      <TipsSheet lists={list ? [list] : BAGS} open={tips} onClose={() => setTips(false)} />
      <BagSheet editing={editing} all={all} bagId={bagId} onClose={() => setEditing(null)} />
    </div>
  );
}

/** 참고: 제목을 누르면 펼쳐짐 */
function TipsSheet({ lists, open, onClose }: { lists: BagList[]; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="sheet-head">
        <div className="sheet-title">{lists.length === 1 ? lists[0].label : '출산가방'} 용도·꿀팁</div>
        <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}><Icon name="x" /></button>
      </div>
      {lists.map((list) => (
        <section key={list.id} className="tips-sec">
          {lists.length > 1 && <h3>{list.label} <span className="muted small">{list.desc}</span></h3>}
          <div className="hint">{list.tipsNote}</div>
          <div className="tips">
            {list.tips.map((t) => (
              <details key={t.title}>
                <summary>{t.title}<Icon name="next" size={18} /></summary>
                <ul>{t.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </details>
            ))}
          </div>
          <a className="hint" href={list.source.url} target="_blank" rel="noreferrer">출처: {list.source.label} 원문 보기 ↗</a>
        </section>
      ))}
    </Sheet>
  );
}

function BagCheck({ on, buy, label, onToggle }: { on?: boolean; buy?: boolean; label: string; onToggle: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={!!on} aria-label={label} className="bag-check" onClick={onToggle}>
      <span className={'bag-box' + (buy ? ' buy' : '') + (on ? ' on' : '')}>{on && <Icon name="check" size={18} stroke={3} />}</span>
    </button>
  );
}

function BagSheet({ editing, all, bagId, onClose }: { editing: BagItem | 'new' | null; all: BagItem[]; bagId: number; onClose: () => void }) {
  const toast = useToast();
  const isNew = editing === 'new';
  const [f, setF] = useState({ name: '', category: '', qty: '', memo: '' });
  const [newCat, setNewCat] = useState<string | null>(null);
  const [target, setTarget] = useState(BAGS[0].id); // 물품이 들어 있는(들어갈) 가방
  const catsOf = (id: number) => uniq(all.filter((b) => bagOf(b) === id).sort((a, b) => (a.order ?? 9e15) - (b.order ?? 9e15)).map((b) => b.category));
  const cats = catsOf(target);

  useEffect(() => {
    if (!editing) return;
    const b = editing === 'new' ? null : editing;
    const id = b ? bagOf(b) : bagId || BAGS[0].id;
    const first = catsOf(id);
    setTarget(id);
    setF({ name: b?.name || '', category: b?.category || first[0] || '', qty: b?.qty || '', memo: b?.memo || '' });
    setNewCat(!b && !first.length ? '' : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const submit = async () => {
    const name = f.name.trim();
    const category = (newCat ?? f.category).trim();
    if (!name || !category) return;
    // 체크 상태는 건드리지 않음 (그 사이 배우자가 체크했을 수 있음)
    if (isNew) {
      // 다른 목록에 같은 이름이 있으면 묶어서 체크를 함께 씀
      const same = all.find((b) => bagOf(b) !== target && nameKey(b.name) === nameKey(name));
      const key = same && (same.key || same.id);
      if (same && !same.key) await save('bag', same.id, { key });
      await save('bag', null, { ...f, name, category, bag: target, key, packed: !!same?.packed, buy: !!same?.buy, order: Date.now() });
    } else {
      await save('bag', (editing as BagItem).id, { ...f, name, category });
    }
    toast(isNew ? '추가했어요' : '저장했어요');
    onClose();
  };

  return (
    <Sheet open={!!editing} onClose={onClose}>
      <div className="sheet-head"><div className="sheet-title">{isNew ? '물품 추가' : '물품 수정'}</div></div>
      <form className="form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {bagId === ALL && (isNew ? (
          <Field label="넣을 가방">
            <Seg items={BAGS.map((b) => ({ key: String(b.id), label: `가방${b.id}` }))} value={String(target)} onChange={(v) => { setTarget(Number(v)); setNewCat(null); setF({ ...f, category: catsOf(Number(v))[0] || '' }); }} />
          </Field>
        ) : (
          <div className="hint">{bagLabel(target)}에 있는 물품을 수정하거나 삭제해요. 다른 가방의 같은 물품은 그대로 남아요.</div>
        ))}
        <Field label="물품이름" htmlFor="bag-name"><input id="bag-name" className="fld" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
        <Field label="분류" htmlFor="bag-cat">
          {newCat === null ? (
            <select id="bag-cat" className="fld" value={f.category} onChange={(e) => (e.target.value === ADD_CAT ? setNewCat('') : setF({ ...f, category: e.target.value }))}>
              {cats.map((c) => <option key={c} value={c}>{c}</option>)}
              <option value={ADD_CAT}>+ 새 분류 추가</option>
            </select>
          ) : (
            <div className="inline">
              <input id="bag-cat" className="fld" placeholder="새 분류 이름" value={newCat} onChange={(e) => setNewCat(e.target.value)} required />
              {cats.length > 0 && <button type="button" className="btn-ghost" onClick={() => setNewCat(null)}>취소</button>}
            </div>
          )}
        </Field>
        <Field label="수량" htmlFor="bag-qty"><input id="bag-qty" className="fld" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
        <Field label="메모" htmlFor="bag-memo"><textarea id="bag-memo" className="fld area" value={f.memo} onChange={(e) => setF({ ...f, memo: e.target.value })} /></Field>
        <div className="actions">
          {!isNew && editing && <DeleteButton onDelete={async () => { await remove('bag', editing.id); toast('삭제했어요'); onClose(); }} />}
          <button type="submit" className="btn-primary grow">저장</button>
        </div>
      </form>
    </Sheet>
  );
}
