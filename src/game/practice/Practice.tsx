import { useEffect, useRef, useState } from "react";
import type { Page, Work } from "../../types/profession";
import { resolveWork, type Draft, type Result, type Results, type Prop } from "./work";
import styles from "./practice.module.css";

type Props = {
  page: Page;
  work: Work;
  results: Results;
  onDone: (result: Result) => void;
  preview: (prop: Prop | null, word?: string) => void;
};

export function Practice({ page, work, results, onDone, preview }: Props) {
  const { kind, items, title } = work;
  const [draft, setDraft] = useState<Draft>({ marked: false, text: "", picks: [] });
  const { marked, text, picks } = draft;
  const result = resolveWork(work, draft);
  const folder = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [move, setMove] = useState<{x: number; y: number} | null>(null);
  const prop = kind === "underline" ? "chalk" : kind === "call" ? marked ? "phone" : null
    : kind === "file" ? "paper" : "pen";
  const word = kind === "underline" ? result?.value : undefined;
  useEffect(() => { preview(prop, word); }, [preview, prop, word]);

  const mark = () => setDraft(old => ({ ...old, marked: true }));
  const pick = (index: number) => {
    const next = picks.includes(index) ? picks.filter(i => i !== index)
      : kind === "compose" ? [...picks, index] : [index];
    setDraft({ ...draft, picks: next });
  };
  const options = <div className={styles.options}>{items.map((item, i) =>
    <button type="button" key={item} aria-pressed={picks.includes(i)} onClick={() => pick(i)}>
      {kind === "compose" && picks.includes(i) && <b>{picks.indexOf(i) + 1}. </b>}{item}
    </button>
  )}</div>;
  const file = () => setDraft({ ...draft, picks: [0] });
  const sheet = kind === "underline" ? styles.board : kind === "call" ? styles.phone : styles.sheet;
  return <section className={styles.practice} data-work={kind}>
    <div className={styles.heading}>
      <span>{title}</span><span>{result ? "Đã thực hiện" : "Đến lượt bạn"}</span>
    </div>
    <p>{page.speaker && <b>{page.speaker} · </b>}{page.text}</p>
    <div className={sheet}>
      {kind === "revise" && <>
        <p>{page.paper}</p>
        <button type="button" className={styles.stroke} aria-pressed={marked}
          onClick={mark} onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerUp={mark}>{items[0]}</button>
        {!marked ? <small>Gạch câu hỏi cũ bằng cách kéo bút hoặc chạm vào dòng trên.</small> : <>
          <label>Câu hỏi bạn sẽ viết lên bảng
            <textarea autoFocus rows={2} maxLength={80} value={text} placeholder="Viết câu hỏi của bạn…"
              onChange={e => setDraft({ ...draft, text: e.target.value })} />
          </label>
          <button className={styles.link} type="button" onClick={() => setDraft({ ...draft, text: items[1] })}>
            Dùng gợi ý “{items[1]}”
          </button>
        </>}
      </>}
      {kind === "file" && <>
        <small>{result ? "Bài của Linh nằm riêng trong bìa." : marked ? "Kéo tờ giấy vào bìa hoặc chạm bìa để cất." : "Chạm tờ giấy để úp mặt chữ xuống."}</small>
        <div className={styles.desk}>
          {!result && <button type="button" className={styles.fold} aria-pressed={marked} onClick={mark}
            style={move ? { transform: "translate("+move.x+"px,"+move.y+"px)" } : undefined}
            onPointerDown={e => {
              if (!marked) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x:e.clientX, y:e.clientY };
            }}
            onPointerMove={e => {
              if (drag.current) setMove({x:e.clientX-drag.current.x,y:e.clientY-drag.current.y});
            }}
            onPointerCancel={() => { drag.current=null; setMove(null); }}
            onPointerUp={e => {
              const rect = folder.current?.getBoundingClientRect();
              if (drag.current && rect && e.clientX >= rect.left && e.clientX <= rect.right &&
                  e.clientY >= rect.top && e.clientY <= rect.bottom) file();
              drag.current=null;
              setMove(null);
            }}>{marked ? "Mặt sau" : items[0]}</button>}
          <button ref={folder} type="button" className={styles.folder} disabled={!marked || !!result}
            onClick={file}>{result ? "Đã cất · " : "Bìa "}{items[1]}</button>
        </div>
      </>}
      {kind === "underline" && <>
        <strong>{results.revise}</strong>
        <small>Chạm hoặc kéo phấn dưới một chi tiết để cả lớp bàn tiếp.</small>
        <div className={styles.chalk}>
          {page.paper?.split(new RegExp("(" + items.map(item => item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")")).map((part,i) => {
            const index = items.indexOf(part);
            if (index < 0) return part;
            const draw = () => setDraft({ ...draft, picks: [index] });
            return <button key={i} type="button" aria-pressed={picks.includes(index)}
              onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerUp={draw} onClick={draw}>{part}</button>;
          })}
        </div>
      </>}
      {kind === "compose" && <>
        <small>Chạm hai câu theo thứ tự bạn muốn hỏi. Chạm lại để gỡ.</small>
        {options}
        <p className={styles.ink}>{picks.map(i=>items[i]).join(" ") || "Ghi chú khi chấm bài…"}</p>
      </>}
      {kind === "annotate" && <>
        <details><summary>Ghi chú của tổ Ngữ văn</summary>{results.compose}</details>
        <p>{page.paper}</p>
        <button type="button" className={styles.margin} aria-pressed={marked} onClick={mark}>
          <s>{page.crossed}</s>
        </button>
        {marked ? <>
          <small>Chọn lời phê để ghi vào lề. Bạn có thể đổi trước khi gấp bài.</small>
          {options}
          {result && <p className={styles.ink}>↳ {result.value}</p>}
        </> : <small>Chạm câu Linh gạch đi để đánh dấu bên lề.</small>}
      </>}
      {kind === "call" && <>
        <strong>{page.speaker}</strong>
        {!marked ? <button type="button" onClick={mark} className={styles.answer}>☎ Nhấc máy</button> :
          <><small>Đã kết nối · Chọn lời mở đầu</small>{options}</>}
      </>}
      {kind === "schedule" && <>
        <p>{page.paper}</p>
        <button type="button" className={styles.stroke} aria-pressed={marked} onClick={mark}>
          Phân tích thêm một ví dụ
        </button>
        {!marked ? <small>Gạch bớt ví dụ để dành chỗ cho phần viết.</small> : <>
          <small>Chọn hoạt động thay thế cho tiết sau.</small>
          {options}
          {result && <p className={styles.ink}>→ {result.value} · “{results.underline}”</p>}
        </>}
      </>}
    </div>
    <button type="button" className="hud-btn" disabled={!result} onClick={()=>result && onDone(result)}>
      {page.action ?? "Ghi lời phê"}
    </button>
  </section>;
}

export function LightSwitch({onOff}: {onOff:()=>void}) {
  return <button type="button" role="switch" aria-checked="true" className={styles.light} onClick={onOff}>
    <span aria-hidden="true" /> Tắt đèn
  </button>;
}

export function WorkSummary({results}: {results:Results}) {
  return <details className={styles.summary}>
    <summary>Xem lại sổ tay của bạn</summary>
    <p><b>Phiếu đọc</b> · {results.revise}</p>
    <p><b>Lời phê</b> · {results.annotate}</p>
    <p><b>Tiết sau</b> · {results.schedule}</p>
  </details>;
}
