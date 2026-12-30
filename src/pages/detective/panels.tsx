import { useMemo, useState } from 'react'
import { clueText, type CaseData, type Category } from './case'
import { type DetectiveState } from '../../services/detectiveFirebase'
import { NoirModal, NoirButton, Stamp, NOIR, TAP, useSynced } from './ui'

type Patch = (p: Record<string, unknown>) => void
export type DetRole = 'A' | 'B'

const CAT_LABEL: Record<Category, string> = { location: 'Địa điểm', time: 'Thời gian', motive: 'Động cơ' }
const CAT_ICON: Record<Category, string> = { location: '📍', time: '🕯️', motive: '🗡️' }

// ─────────────────────────────────────────────────────────────
//  1. CASE FILE — the crime briefing
// ─────────────────────────────────────────────────────────────
export function CaseFilePanel({ c, cipherSolved, onClose }: {
  c: CaseData; cipherSolved: boolean; onClose: () => void
}) {
  const { config } = c
  return (
    <NoirModal title="Hồ Sơ Vụ Án" subtitle="TỐI MẬT · PHÒNG TRỌNG ÁN" onClose={onClose}>
      <p style={{ fontFamily: 'Georgia, serif', fontSize: 14, color: NOIR.ink, lineHeight: 1.6 }}>
        Nạn nhân được tìm thấy đã chết, bên cạnh là <b>{config.weapons[c.crimeWeapon]}</b>.
        Có <b>{c.n}</b> kẻ tình nghi, mỗi người ở một <b>địa điểm</b> khác nhau,
        vào một <b>thời điểm</b> khác nhau, với một <b>động cơ</b> riêng.
      </p>
      <div style={{ margin: '12px 0', padding: 12, background: 'rgba(0,0,0,0.05)', borderRadius: 8 }}>
        <Row label="Hiện trường">
          {cipherSolved
            ? <b style={{ color: NOIR.crimson }}>{config.locations[c.crimeLocation]}</b>
            : <span style={{ fontFamily: '"Courier New", monospace', color: NOIR.inkSoft }}>??? — giải mã mẩu giấy</span>}
        </Row>
        <Row label="Hung khí"><b>{config.weapons[c.crimeWeapon]}</b></Row>
      </div>
      <div style={{ fontFamily: '"Courier New", monospace', fontSize: 12, color: NOIR.inkSoft, lineHeight: 1.6 }}>
        <b>KẺ TÌNH NGHI</b>
        <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
          {config.suspects.map((s, i) => <li key={i}>{s}</li>)}
        </ul>
      </div>
      <p style={{ fontFamily: 'Georgia, serif', fontSize: 13, color: NOIR.inkSoft, marginTop: 12, fontStyle: 'italic' }}>
        Mục tiêu: xác định kẻ đã có mặt ở hiện trường — đó là hung thủ — và nói ra động cơ của hắn.
        Hai thám tử giữ các manh mối khác nhau; phải ghép lại mới ra.
      </p>
    </NoirModal>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0', fontSize: 13, fontFamily: 'Georgia, serif', color: NOIR.ink }}>
      <span style={{ color: NOIR.inkSoft }}>{label}</span>
      <span>{children}</span>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  2. CLUES — this detective's evidence slips (always readable)
// ─────────────────────────────────────────────────────────────
export function CluesPanel({ c, role, onClose }: { c: CaseData; role: DetRole; onClose: () => void }) {
  const idx = role === 'A' ? c.aClues : c.bClues
  return (
    <NoirModal title={`Manh Mối — Thám tử ${role}`} subtitle={`${idx.length} bằng chứng · chỉ bạn thấy`} onClose={onClose} accent={NOIR.brass}>
      <p style={{ fontFamily: 'Georgia, serif', fontSize: 12.5, color: NOIR.inkSoft, marginBottom: 10, fontStyle: 'italic' }}>
        Đồng đội giữ những manh mối khác. Đọc to cho nhau để ghép lại.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {idx.map((ci, k) => (
          <div key={ci} style={{
            padding: '10px 12px', background: NOIR.paper,
            borderLeft: `4px solid ${NOIR.crimson}`, borderRadius: '0 6px 6px 0',
            boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
            fontFamily: 'Georgia, serif', fontSize: 13.5, color: NOIR.ink, lineHeight: 1.45,
            transform: `rotate(${(k % 2 ? 0.5 : -0.5)}deg)`,
          }}>
            <span style={{ color: NOIR.crimsonDim, fontWeight: 700, marginRight: 6 }}>#{k + 1}</span>
            {clueText(c.allClues[ci], c.config)}
          </div>
        ))}
      </div>
    </NoirModal>
  )
}

// ─────────────────────────────────────────────────────────────
//  3. DEDUCTION GRID — shared logic-grid scratchpad
// ─────────────────────────────────────────────────────────────
export function DeductionPanel({ c, state, patch, onClose }: {
  c: CaseData; state: DetectiveState; patch: Patch; onClose: () => void
}) {
  const [tab, setTab] = useState<Category>('location')
  const [local, sync] = useSynced({ marks: state.marks } as Record<string, unknown>, patch)
  const marks = (local.marks as Record<string, number[][]>) || {}
  const grid = marks[tab] || Array.from({ length: c.n }, () => new Array(c.n).fill(0))

  const valNames = (cat: Category) =>
    cat === 'location' ? c.config.locations : cat === 'time' ? c.config.times : c.config.motives

  function cycle(s: number, v: number) {
    const next = grid.map(row => [...row])
    next[s][v] = (next[s][v] + 1) % 3   // 0 blank → 1 ✓ → 2 ✗
    sync({ marks: { ...marks, [tab]: next } })
  }

  // flag impossible columns/rows (more than one ✓)
  const colDup = Array.from({ length: c.n }, (_, v) => grid.filter(r => r[v] === 1).length > 1)
  const rowDup = grid.map(r => r.filter(x => x === 1).length > 1)

  return (
    <NoirModal title="Bảng Suy Luận" subtitle="Đánh dấu ✓ / ✗ · cả hai cùng thấy" onClose={onClose} accent={NOIR.ink}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {(['location', 'time', 'motive'] as Category[]).map(cat => (
          <button key={cat} type="button" onClick={() => setTab(cat)} style={{
            ...TAP, flex: 1, padding: '7px 4px', borderRadius: 7, fontSize: 12, fontWeight: 700,
            fontFamily: 'Georgia, serif',
            background: tab === cat ? NOIR.ink : 'rgba(0,0,0,0.05)',
            color: tab === cat ? NOIR.paper : NOIR.inkSoft,
          }}>{CAT_ICON[cat]} {CAT_LABEL[cat]}</button>
        ))}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', margin: '0 auto', fontFamily: '"Courier New", monospace' }}>
          <thead>
            <tr>
              <th style={{ width: 70 }} />
              {valNames(tab).map((vn, v) => (
                <th key={v} style={{
                  fontSize: 9, color: colDup[v] ? NOIR.crimson : NOIR.inkSoft, padding: '2px 1px',
                  maxWidth: 46, lineHeight: 1.1, verticalAlign: 'bottom',
                }}>{vn}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {c.config.suspects.map((sn, s) => (
              <tr key={s}>
                <td style={{ fontSize: 10, color: rowDup[s] ? NOIR.crimson : NOIR.ink, paddingRight: 6, textAlign: 'right', maxWidth: 72, fontWeight: 700 }}>{sn}</td>
                {valNames(tab).map((_, v) => {
                  const m = grid[s][v]
                  return (
                    <td key={v} style={{ padding: 2 }}>
                      <button type="button" onClick={() => cycle(s, v)} style={{
                        ...TAP, width: 34, height: 34, borderRadius: 6,
                        border: `1.5px solid ${NOIR.inkSoft}55`,
                        background: m === 1 ? `${NOIR.green}22` : m === 2 ? `${NOIR.crimson}18` : NOIR.paper,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 18, fontWeight: 800,
                        color: m === 1 ? NOIR.green : m === 2 ? NOIR.crimson : 'transparent',
                      }}>{m === 1 ? '✓' : m === 2 ? '✗' : '·'}</button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontFamily: 'Georgia, serif', fontSize: 11.5, color: NOIR.inkSoft, marginTop: 10, fontStyle: 'italic' }}>
        Mỗi hàng và mỗi cột chỉ có đúng một ✓. Ô đỏ = bạn đang mâu thuẫn.
      </p>
    </NoirModal>
  )
}

// ─────────────────────────────────────────────────────────────
//  4. CIPHER — decode the note to reveal the crime scene
// ─────────────────────────────────────────────────────────────
export function CipherPanel({ c, role, state, patch, onClose }: {
  c: CaseData; role: DetRole; state: DetectiveState; patch: Patch; onClose: () => void
}) {
  const [guess, setGuess] = useState(role === 'A' ? c.cipher.offset : 0)
  const solved = !!state.cipherSolved

  const decoded = useMemo(() => c.cipher.numbers.map(x => {
    const k = x - guess
    return k >= 1 && k <= 26 ? String.fromCharCode(64 + k) : '·'
  }).join(''), [guess, c.cipher.numbers])

  const correct = decoded.toLowerCase() === c.cipher.plaintext

  return (
    <NoirModal title="Mẩu Giấy Mã Hóa" subtitle="Tìm thấy tại hiện trường" onClose={onClose}>
      {solved ? (
        <div style={{ textAlign: 'center', padding: '12px 0' }}>
          <Stamp text="Đã giải" />
          <p style={{ fontFamily: 'Georgia, serif', fontSize: 15, color: NOIR.ink, marginTop: 14 }}>
            Hiện trường: <b style={{ color: NOIR.crimson }}>{c.config.locations[c.crimeLocation]}</b>
          </p>
          <p style={{ fontFamily: 'Georgia, serif', fontSize: 12.5, color: NOIR.inkSoft, marginTop: 6, fontStyle: 'italic' }}>
            Giờ hãy tìm trong bảng suy luận: ai đã ở đó? Đó là hung thủ.
          </p>
        </div>
      ) : (
        <>
          <p style={{ fontFamily: 'Georgia, serif', fontSize: 13, color: NOIR.ink, lineHeight: 1.5 }}>
            Dãy số mật mã. Mỗi số = thứ tự chữ cái (A=1…Z=26), <b>cộng thêm một khóa dịch</b>.
            Trừ khóa dịch đi rồi đổi về chữ sẽ ra tên hiện trường.
          </p>
          <div style={{
            margin: '12px 0', padding: '12px 10px', background: NOIR.paper,
            border: `1px dashed ${NOIR.inkSoft}`, borderRadius: 8, textAlign: 'center',
            fontFamily: '"Courier New", monospace', fontSize: 18, letterSpacing: 2, color: NOIR.ink,
          }}>
            {c.cipher.numbers.join(' · ')}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, margin: '6px 0 12px' }}>
            <span style={{ fontSize: 13, fontFamily: 'Georgia, serif', color: NOIR.inkSoft }}>Khóa dịch:</span>
            <button type="button" onClick={() => setGuess(g => Math.max(0, g - 1))} style={stepBtn}>−</button>
            <span style={{ fontSize: 22, fontWeight: 800, color: NOIR.crimson, width: 30, textAlign: 'center', fontFamily: '"Courier New", monospace' }}>{guess}</span>
            <button type="button" onClick={() => setGuess(g => Math.min(9, g + 1))} style={stepBtn}>+</button>
          </div>

          {role === 'A' && (
            <p style={{ fontFamily: '"Courier New", monospace', fontSize: 11.5, color: NOIR.green, textAlign: 'center', marginBottom: 10 }}>
              [Chỉ Thám tử A thấy] Khóa dịch đúng là <b>+{c.cipher.offset}</b>.
            </p>
          )}
          {role === 'B' && (
            <p style={{ fontFamily: '"Courier New", monospace', fontSize: 11.5, color: NOIR.inkSoft, textAlign: 'center', marginBottom: 10 }}>
              Hỏi Thám tử A khóa dịch là bao nhiêu.
            </p>
          )}

          <div style={{
            padding: '10px', background: 'rgba(0,0,0,0.05)', borderRadius: 8, textAlign: 'center',
            fontFamily: '"Courier New", monospace', fontSize: 22, letterSpacing: 4, fontWeight: 800,
            color: correct ? NOIR.green : NOIR.ink, textTransform: 'uppercase',
          }}>{decoded}</div>

          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <NoirButton onClick={() => patch({ cipherSolved: true })} disabled={!correct}>
              {correct ? 'Xác nhận hiện trường' : 'Chưa đúng tên địa điểm'}
            </NoirButton>
          </div>
        </>
      )}
    </NoirModal>
  )
}

const stepBtn: React.CSSProperties = {
  ...TAP, width: 34, height: 34, borderRadius: 17, background: NOIR.ink, color: NOIR.paper,
  fontSize: 20, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
}

// ─────────────────────────────────────────────────────────────
//  5. ACCUSATION — name the culprit + motive
// ─────────────────────────────────────────────────────────────
export function AccusationPanel({ c, state, patch, onClose }: {
  c: CaseData; state: DetectiveState; patch: Patch; onClose: () => void
}) {
  const [suspect, setSuspect] = useState(state.accusedSuspect ?? -1)
  const [motive, setMotive] = useState(state.accusedMotive ?? -1)
  const verdict = state.verdict || 'none'
  const cipherSolved = !!state.cipherSolved

  function submit() {
    const correct = suspect === c.culprit && motive === c.crimeMotive
    patch({ accusedSuspect: suspect, accusedMotive: motive, verdict: correct ? 'solved' : 'wrong' })
  }

  if (verdict === 'solved') {
    return (
      <NoirModal title="Vụ Án Khép Lại" onClose={onClose} accent={NOIR.green}>
        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <Stamp text="Phá án" />
          <p style={{ fontFamily: 'Georgia, serif', fontSize: 15, color: NOIR.ink, marginTop: 16, lineHeight: 1.6 }}>
            Hung thủ là <b style={{ color: NOIR.crimson }}>{c.config.suspects[c.culprit]}</b>, có mặt tại{' '}
            <b>{c.config.locations[c.crimeLocation]}</b> lúc <b>{c.config.times[c.crimeTime]}</b>,
            ra tay bằng <b>{c.config.weapons[c.crimeWeapon]}</b> vì <b>{c.config.motives[c.crimeMotive]}</b>.
          </p>
        </div>
      </NoirModal>
    )
  }

  return (
    <NoirModal title="Lời Buộc Tội" subtitle="Chỉ một cơ hội mỗi lần — chắc chắn hãy nói" onClose={onClose}>
      {!cipherSolved && (
        <div style={{ padding: 10, background: `${NOIR.crimson}12`, borderRadius: 8, marginBottom: 12, fontFamily: 'Georgia, serif', fontSize: 12.5, color: NOIR.crimsonDim }}>
          Chưa biết hiện trường — hãy giải mẩu giấy trước, nếu không chỉ là đoán mò.
        </div>
      )}
      {verdict === 'wrong' && (
        <div style={{ padding: 10, background: `${NOIR.crimson}18`, borderRadius: 8, marginBottom: 12, textAlign: 'center' }}>
          <Stamp text="Sai rồi" color={NOIR.crimson} />
          <p style={{ fontFamily: 'Georgia, serif', fontSize: 12.5, color: NOIR.ink, marginTop: 10 }}>Kẻ đó ngoại phạm. Xem lại manh mối.</p>
        </div>
      )}

      <Chooser label="Hung thủ là" names={c.config.suspects} value={suspect} onChange={setSuspect} />
      <Chooser label="Vì động cơ" names={c.config.motives} value={motive} onChange={setMotive} />

      <div style={{ textAlign: 'center', marginTop: 16 }}>
        <NoirButton onClick={submit} disabled={suspect < 0 || motive < 0}>Buộc tội</NoirButton>
      </div>
    </NoirModal>
  )
}

function Chooser({ label, names, value, onChange }: {
  label: string; names: string[]; value: number; onChange: (v: number) => void
}) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontFamily: 'Georgia, serif', fontSize: 13, color: NOIR.inkSoft, marginBottom: 6 }}>{label}:</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {names.map((n, i) => (
          <button key={i} type="button" onClick={() => onChange(i)} style={{
            ...TAP, padding: '7px 11px', borderRadius: 7, fontSize: 12.5, fontFamily: 'Georgia, serif', fontWeight: 600,
            background: value === i ? NOIR.crimson : 'rgba(0,0,0,0.05)',
            color: value === i ? NOIR.paper : NOIR.ink,
            border: `1px solid ${value === i ? NOIR.crimson : 'transparent'}`,
          }}>{n}</button>
        ))}
      </div>
    </div>
  )
}
