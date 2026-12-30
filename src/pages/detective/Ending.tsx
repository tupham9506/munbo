import { faceUrl } from './assets'
import type { CaseData } from './case'
import { CHAPTERS } from './content'
import { Stars } from './Lobby'
import { starsFor, type GameState } from './state'
import { Pic, catName } from './ui'

export default function Ending({ c, g, onNext, onRetry, onLobby, onLook }: {
  c: CaseData; g: GameState; onNext: () => void; onRetry: () => void; onLobby: () => void; onLook: () => void
}) {
  const solved = g.verdict === 'solved'
  const who = c.suspects[c.culprit]
  const last = g.chapter === CHAPTERS.length - 1
  return (
    <div className="ta-end" role="dialog" aria-label={solved ? 'Đã phá án' : 'Vụ án nguội lạnh'}>
      <div className="ta-end-in">
        {solved ? (
          <>
            <h2>{last ? 'Khép lại toàn bộ hồ sơ' : 'Đã phá án'}</h2>
            <div style={{ display: 'flex', justifyContent: 'center' }}><Stars n={starsFor(g)} size={36} /></div>
            <div className="ta-row" style={{ justifyContent: 'center', alignItems: 'stretch' }}>
              {[{ s: who, as: 'Hung thủ' }, ...(c.accomplice >= 0 ? [{ s: c.suspects[c.accomplice], as: 'Kẻ bao che' }] : [])].map(({ s, as }) => (
                <div className="ta-person" key={as} style={{ width: 'min(200px, 46%)' }}><img src={faceUrl(s.face)} alt="" /><b>{s.name}</b><span>{as}</span></div>
              ))}
            </div>
            <div className="ta-vals">
              {c.cats.map(cat => {
                const v = c.values[cat][c.solution[cat][c.culprit]]
                return <div className="ta-val" key={cat}><Pic cat={cat} value={v} size={62} moves={c.rules.moves} /><span><small>{catName(c, cat)}</small><br />{v.name}</span></div>
              })}
            </div>
            <div className="ta-thread">{c.chapter.thread}</div>
            {!last && <p>Lá thư nặc danh của vụ này đã được cất vào hồ sơ. Giữ kỹ, vụ cuối cùng sẽ cần đến.</p>}
            {!last && <button type="button" className="ta-btn wide" onClick={onNext}>Vụ tiếp theo: {CHAPTERS[g.chapter + 1].title}</button>}
          </>
        ) : (
          <>
            <h2>Vụ án nguội lạnh</h2>
            <p>Ba lần buộc tội sai, hung thủ thật đã cao chạy xa bay. Chơi lại sẽ có hung thủ và manh mối hoàn toàn mới.</p>
            <button type="button" className="ta-btn wide" onClick={onRetry}>Điều tra lại từ đầu</button>
          </>
        )}
        <div className="ta-row" style={{ justifyContent: 'center' }}>
          {solved && <button type="button" className="ta-btn quiet" onClick={onLook}>Xem lại hồ sơ</button>}
          <button type="button" className="ta-btn quiet" onClick={onLobby}>Về danh sách vụ án</button>
        </div>
      </div>
    </div>
  )
}
