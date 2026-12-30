import { useMemo, useState } from 'react'
import { Clock, Dial, NoteSlip, Pic, Sheet, Tip } from '../ui'
import { decipher, makePrints } from '../minigames'
import { noteFound } from '../state'
import { useDraft } from '../draft'
import Fingerprint from '../Fingerprint'
import type { PanelProps } from './types'

// ── Cipher: one reads the clocks, the other turns the dials ────────

export function CipherPanel({ c, g, role, partner, patch, onClose }: PanelProps) {
  const { key, numbers } = c.cipher
  const [guess, setGuess] = useDraft({ g, role }, 'cipher', key.map(() => 1))
  const [wrong, setWrong] = useState<number | null>(null)
  const other = partner || 'đồng đội'
  const text = decipher(numbers, guess)
  const pick = (i: number) => {
    if (i === c.crimeLocation && guess.every((d, k) => d === key[k])) patch({ cipherSolved: true })
    else setWrong(i)
  }
  return (
    <Sheet title="Bức điện mật" subtitle="Tìm ra hiện trường vụ án" img="vintage_radio_transceiver" tone="#7a5a1e" onClose={onClose}>
      {g.cipherSolved ? (
        <>
          <Tip kind="good">Đã giải: vụ án xảy ra ở <b>{c.places[c.crimeLocation].name}</b>. Người {c.rules.moves ? 'đến' : 'ở'} đó chính là hung thủ.</Tip>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Pic cat="location" value={c.places[c.crimeLocation]} size={260} /></div>
        </>
      ) : role === 'A' ? (
        <>
          <p style={{ fontSize: 16 }}>
            Trong túi nạn nhân có {key.length > 1 ? `${key.length} chiếc đồng hồ` : 'một chiếc đồng hồ'} đã chết máy.
            {' '}Đọc giờ trên từng chiếc, <b>từ trái sang phải</b>, cho {other}.
          </p>
          <div className="ta-clocks">{key.map((d, i) => <Clock key={i} hour={d} size={150} />)}</div>
          <Tip>{other} đang giữ bức điện và các nút xoay. Khi {other} giải xong, phòng lab và rương khóa sẽ mở.</Tip>
        </>
      ) : (
        <>
          <p style={{ fontSize: 16 }}>
            Mỗi chữ cái đã đổi thành số (A=1, B=2 … Z=26) rồi <b>cộng thêm khóa</b>. Hỏi {other} mấy giờ, rồi xoay khóa cho đúng để hiện chữ.
          </p>
          <div className="ta-dials">
            {guess.map((d, i) => <Dial key={i} label={`Khóa ${i + 1}`} value={d} min={1} max={9}
              onChange={v => { setGuess(guess.map((x, k) => (k === i ? v : x))); setWrong(null) }} />)}
          </div>
          <div className="ta-tape" aria-label={`Chữ giải được: ${text}`}>
            {numbers.map((x, i) => <div key={i}><i>{x}</i><b>{text[i]}</b></div>)}
          </div>
          <section>
            <h3 className="ta-sub">Bức điện chỉ nơi nào?</h3>
            {wrong !== null && <div style={{ marginBottom: 10 }}><Tip kind="bad">Chữ hiện ra chưa khớp với {c.places[wrong].name}. Hỏi lại {other} giờ trên đồng hồ.</Tip></div>}
            <div className="ta-vals">
              {c.places.map((p, i) => (
                <button key={p.pano} type="button" className="ta-val" onClick={() => pick(i)}><Pic cat="location" value={p} size={72} />{p.name}</button>
              ))}
            </div>
          </section>
        </>
      )}
    </Sheet>
  )
}

// ── Chest: the code follows from notes both detectives found ───────

export function ChestPanel({ c, g, role, partner, patch, onClose }: PanelProps) {
  const { code } = c.safe
  const [dial, setDial] = useDraft({ g, role }, 'chest', code.map((_, i) => i))
  const [wrong, setWrong] = useState('')
  const count = (r: string) => c.notes.filter((x, i) => x.owner === r && noteFound(c, g, i)).length
  const all = (r: string) => c.notes.filter(x => x.owner === r).length
  const mine = c.notes.filter((x, i) => x.owner === role && noteFound(c, g, i))
  const otherRole = role === 'A' ? 'B' : 'A'
  const other = partner || 'Đồng đội'
  return (
    <Sheet title="Rương khóa số" subtitle={`Mã có ${code.length} chữ số khác nhau`} img="treasure_chest" tone="#8a4b2a" onClose={onClose}>
      {g.safeSolved ? (
        <Tip kind="good">Rương đã mở! Mỗi người có thêm {c.tuning.safeClues} manh mối mới trong sổ tay.</Tip>
      ) : (
        <>
          <p style={{ fontSize: 16 }}>
            Nạn nhân quên mã và đã thử nhiều lần. Các mẩu giấy ghi lại những lần thử <b>sai</b> nằm rải rác trong các phòng, mỗi người giữ một nửa.
          </p>
          <Tip>Bạn có {count(role)}/{all(role)} mẩu giấy. {other} có {count(otherRole)}/{all(otherRole)}. Cần đủ cả hai bên mới suy ra được mã.</Tip>
          {mine.length > 0 && <div className="ta-slips">{mine.map((x, i) => <NoteSlip key={i} note={x} />)}</div>}
          <div className="ta-dials">
            {dial.map((d, i) => <Dial key={i} label={`Số ${i + 1}`} value={d} max={9}
              onChange={v => { setDial(dial.map((x, k) => (k === i ? v : x))); setWrong('') }} />)}
          </div>
          {wrong && <Tip kind="bad">Rương không mở với mã {wrong}.</Tip>}
          <button type="button" className="ta-btn wide" onClick={() => {
            if (dial.every((d, i) => d === code[i])) patch({ safeSolved: true })
            else setWrong(dial.join(''))
          }}>Mở rương</button>
        </>
      )}
    </Sheet>
  )
}

// ── Lab: one describes the print, the other finds it ───────────────

export function LabPanel({ c, g, role, partner, patch, onWrongPrint, onClose }: PanelProps & { onWrongPrint: (tries: number) => void }) {
  const puzzle = useMemo(() => makePrints(c.seed, g.printTries, c.tuning.prints), [c, g.printTries])
  const [picked, setPicked] = useState<{ tries: number; i: number } | null>(null)
  const other = partner || 'đồng đội'
  const sel = picked?.tries === g.printTries ? picked.i : null
  return (
    <Sheet title="Phòng lab" subtitle={`Dấu tay ở ${c.places[c.crimeLocation].name}`} img="vintage_microscope" tone="#157a86" onClose={onClose}>
      {g.printSolved ? (
        <>
          <Tip kind="good">Đã khớp! Có bằng chứng này, các nghi phạm phải chịu lấy lời khai.</Tip>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Fingerprint print={puzzle.target} size={220} /></div>
        </>
      ) : (
        <>
          {g.printTries > 0 && <Tip kind="bad">Lần trước không khớp, nên đây là một dấu tay và một bộ hồ sơ mới.</Tip>}
          {role === 'A' ? (
            <>
              <p style={{ fontSize: 16 }}>Bạn giữ dấu tay lấy từ hiện trường. Hãy <b>tả</b> cho {other}:</p>
              <div className="ta-row" style={{ justifyContent: 'center', alignItems: 'flex-start', gap: 22 }}>
                <div className="ta-print" style={{ width: 250 }}><Fingerprint print={puzzle.target} /></div>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: 16, lineHeight: 1.9 }}>
                  <li>Vân cong về bên nào, xoáy tròn hay hình núi?</li>
                  <li>Các đường vân thưa, vừa hay dày?</li>
                  <li>Có vết sẹo không, nằm ngang hay chéo hướng nào?</li>
                  <li>Có mấy chấm tròn?</li>
                </ul>
              </div>
            </>
          ) : (
            <>
              <p style={{ fontSize: 16 }}>{other} đang giữ dấu tay ở hiện trường. Hỏi kỹ từng đặc điểm rồi chọn hồ sơ khớp hoàn toàn.</p>
              <div className="ta-prints">
                {puzzle.archive.map((p, i) => (
                  <button key={i} type="button" className="ta-print" aria-pressed={sel === i} onClick={() => setPicked({ tries: g.printTries, i })}>
                    <Fingerprint print={p} />Hồ sơ {i + 1}
                  </button>
                ))}
              </div>
              <button type="button" className="ta-btn wide" disabled={sel === null} onClick={() => {
                if (sel === puzzle.answer) patch({ printSolved: true })
                else onWrongPrint(g.printTries)
              }}>{sel === null ? 'Chọn một hồ sơ' : `Hồ sơ ${sel + 1} là dấu tay này`}</button>
            </>
          )}
        </>
      )}
    </Sheet>
  )
}
