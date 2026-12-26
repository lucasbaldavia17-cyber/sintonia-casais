import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { motion } from 'framer-motion';
import { Trophy, Tv } from 'lucide-react';
import { MODIFIER_META, NetworkInfoResponse, PublicRoomState } from '@shared/types';
import { BrandMark } from '../components/BrandMark';
import { ModifierBadge } from '../components/ModifierBadge';
import { TimerBar } from '../components/TimerBar';
import { TuningMeter } from '../components/TuningMeter';

interface Props {
  room: PublicRoomState;
  getServerNow: () => number;
}

export function TvScreen({ room, getServerNow }: Props) {
  const [qrUrl, setQrUrl] = useState('');
  const [joinLink, setJoinLink] = useState('');
  const [activeRevealIdx, setActiveRevealIdx] = useState(0);

  useEffect(() => {
    const buildQr = async () => {
      let base = window.location.origin;
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        try {
          const res = await fetch('/api/network-info');
          if (res.ok) {
            const info = (await res.json()) as NetworkInfoResponse;
            if (info.lanUrls.length > 0) base = info.lanUrls[0];
          }
        } catch {
          // ignore
        }
      }
      const url = `${base}/?room=${encodeURIComponent(room.code)}`;
      setJoinLink(url);
      try {
        const data = await QRCode.toDataURL(url, {
          width: 280,
          margin: 2,
          color: { dark: '#1A130D', light: '#F8F1DF' },
        });
        setQrUrl(data);
      } catch {
        // ignore
      }
    };
    buildQr();
  }, [room.code]);

  const round = room.currentRound;
  useEffect(() => {
    if (room.state !== 'REVEAL_SEQUENCE' || !round || round.results.length === 0) return;
    const stepMs = round.revealStepDurationMs || 2200;
    const tick = () => {
      const refNow = round.isPaused && round.pausedAt ? round.pausedAt : getServerNow();
      const elapsed = Math.max(0, refNow - round.phaseStartedAt);
      setActiveRevealIdx(Math.min(round.results.length - 1, Math.floor(elapsed / stepMs)));
    };
    tick();
    if (round.isPaused) return;
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [room.state, round?.phaseStartedAt, round?.isPaused, round?.pausedAt, round?.results.length, getServerNow]);

  return (
    <div className="h-[100dvh] w-full flex flex-col p-6 overflow-hidden relative">
      {/* Header de estúdio */}
      <header className="shrink-0 flex items-center justify-between mb-4 z-10">
        <div className="flex items-center gap-3">
          <BrandMark size={48} />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="led led-red on blink" />
              <span className="engrave engrave-light !text-[9px]">No ar · telão</span>
            </div>
            <h1 className="t-wide text-3xl uppercase leading-none text-[#F8F1DF]">
              Sintonia
            </h1>
          </div>
        </div>

        <div className="lcd flex items-center gap-3 px-5 py-2.5">
          <Tv className="w-5 h-5 opacity-75" />
          <span className="t-mono text-xs opacity-70 tracking-widest">CANAL</span>
          <span className="t-mono text-3xl tracking-[0.22em]">{room.code}</span>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex items-center justify-center relative">
        {room.state === 'LOBBY' && (
          <div className="grid grid-cols-2 gap-8 w-full max-w-5xl items-center">
            <div className="text-center space-y-4">
              {qrUrl && (
                <div className="faceplate screws p-5 pt-7 inline-block">
                  <img src={qrUrl} alt="QR" className="w-56 h-56 block rounded-xl" />
                </div>
              )}
              <p className="t-serif italic text-2xl text-[#FFB23F]">
                Aponte a câmera para sintonizar
              </p>
              <p className="t-mono text-sm text-[#CDBD9C]">{joinLink}</p>
            </div>

            <div className="faceplate screws p-6 pt-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="t-wide text-2xl uppercase text-[#1A130D]">
                  Duplas no estúdio
                </h2>
                <span className="lcd lcd-flat px-3 py-1 t-mono text-sm">
                  {room.couples.filter((c) => c.playerIds.length === 2).length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 max-h-[50vh] overflow-y-auto pr-1">
                {room.couples.map((c) => {
                  const full = c.playerIds.length === 2;
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl px-4 py-3 flex items-center justify-between"
                      style={{
                        background: full ? '#DCCFB2' : '#F0D9A0',
                        boxShadow: 'inset 0 2px 4px rgba(80,55,20,.35)',
                      }}
                    >
                      <span className="t-wide text-lg uppercase text-[#1A130D]">{c.name}</span>
                      <span className="flex items-center gap-1.5 t-mono text-sm text-[#3d3124]">
                        <span className={`led on ${full ? 'led-lock' : 'led-amber'}`} />
                        {c.playerIds.length}/2
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {room.state === 'ROUND_INTRO' && round && (
          <>
            <div className="rings" style={{ color: MODIFIER_META[round.modifier].color }}>
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="faceplate screws relative z-10 p-12 text-center space-y-5 max-w-2xl">
              <div className="text-8xl">{MODIFIER_META[round.modifier].emoji}</div>
              <ModifierBadge modifier={round.modifier} size="lg" />
              <p className="t-serif italic text-3xl text-[#1A130D]">
                {MODIFIER_META[round.modifier].description}
              </p>
            </div>
          </>
        )}

        {(room.state === 'ANSWERING' || room.state === 'WAGER') && round && (
          <div className="w-full max-w-4xl space-y-6 text-center">
            <ModifierBadge modifier={round.modifier} size="lg" />
            <TimerBar
              startsAt={round.answerStartsAt ?? round.phaseStartedAt}
              endsAt={round.phaseEndsAt}
              getServerNow={getServerNow}
              color={MODIFIER_META[round.modifier].color}
            />
            <div className="faceplate screws p-10 pt-12">
              <h2 className="t-serif text-5xl leading-tight text-[#1A130D]">
                {room.state === 'WAGER'
                  ? 'Querem apostar dobrado antes do sinal?'
                  : round.question?.text}
              </h2>
              {round.question?.options && (
                <div className="grid grid-cols-2 gap-4 mt-8">
                  {round.question.options.map((o, i) => (
                    <div
                      key={i}
                      className="rounded-xl py-4 px-5 t-wide text-xl uppercase text-[#1A130D]"
                      style={{
                        background: '#DCCFB2',
                        boxShadow: 'inset 0 2px 4px rgba(80,55,20,.38)',
                      }}
                    >
                      {o}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="lcd inline-flex items-center gap-2 px-5 py-2 t-mono text-lg">
              {round.votedPlayerIds.length} sinais travados
            </div>
          </div>
        )}

        {room.state === 'REVEAL_SEQUENCE' && round && round.results[activeRevealIdx] && (
          <motion.div
            key={round.results[activeRevealIdx].coupleId}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="faceplate screws p-8 pt-10 w-full max-w-3xl text-center space-y-5"
          >
            <TuningMeter
              coupleId={round.results[activeRevealIdx].coupleId}
              matched={round.results[activeRevealIdx].matched}
              scaleDiff={round.results[activeRevealIdx].scaleDiff}
              missingA={!round.results[activeRevealIdx].votes[0]?.chosenLabel}
              missingB={!round.results[activeRevealIdx].votes[1]?.chosenLabel}
            />
            <h2 className="t-wide text-4xl uppercase text-[#1A130D]">
              {round.results[activeRevealIdx].coupleName}
            </h2>
            <div
              className="inline-block px-6 py-2 rounded-full t-wide text-2xl uppercase"
              style={{
                backgroundColor: round.results[activeRevealIdx].matched
                  ? '#47D39B'
                  : round.results[activeRevealIdx].shieldSaved
                    ? '#2A9D96'
                    : '#E5472B',
                color: round.results[activeRevealIdx].matched ? '#1A130D' : '#FFF8E8',
                boxShadow: '0 0 0 2px #0b0805',
              }}
            >
              {round.results[activeRevealIdx].matched
                ? `SINTONIA! +${round.results[activeRevealIdx].pointsDelta} pts`
                : round.results[activeRevealIdx].shieldSaved
                  ? 'SALVO PELO ESCUDO!'
                  : `SEM SINAL! (${round.results[activeRevealIdx].pointsDelta} pt)`}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {round.results[activeRevealIdx].votes.map((v, idx) => (
                <div
                  key={v.playerId}
                  className="rounded-2xl p-4"
                  style={{
                    background: '#DCCFB2',
                    boxShadow: 'inset 0 2px 4px rgba(80,55,20,.38)',
                  }}
                >
                  <div className="flex items-center justify-center gap-2 text-xs text-[#5B4B3A] font-bold uppercase">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{
                        background: idx === 0 ? '#E5472B' : '#F8F1DF',
                        boxShadow: '0 0 0 1px #0b0805',
                      }}
                    />
                    {v.playerName}
                  </div>
                  <div className="t-serif text-3xl text-[#1A130D] mt-1">
                    {v.chosenLabel ?? 'sem sinal'}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {room.state === 'TABLE_VETO' && round?.activeVeto && (
          <div className="faceplate screws p-10 text-center space-y-4 max-w-2xl">
            <div className="text-6xl">⚖️</div>
            <h2 className="t-wide text-4xl uppercase text-[#1A130D]">
              Tribunal da Mesa — {round.activeVeto.coupleName}
            </h2>
            <div className="lcd inline-block px-6 py-2 t-mono text-2xl">
              {round.activeVeto.votesCount}/{round.activeVeto.eligibleJudgesCount} juízes
            </div>
          </div>
        )}

        {(room.state === 'LEADERBOARD' || room.state === 'GAME_OVER') && (
          <div className="w-full max-w-3xl space-y-3">
            <div className="flex items-center justify-center gap-4 mb-4">
              {room.state === 'GAME_OVER' ? (
                <div className="vinyl spin-slow w-16 h-16 grid place-items-center">
                  <div className="w-6 h-6 rounded-full bg-[#E7B04A] grid place-items-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#14100C]" />
                  </div>
                </div>
              ) : (
                <Trophy className="w-10 h-10 text-[#FFB23F]" />
              )}
              <h2 className="t-wide text-4xl uppercase text-[#F8F1DF]">
                {room.state === 'GAME_OVER' ? 'Pódio Final!' : 'Placar da Rádio'}
              </h2>
            </div>
            {room.leaderboard.map((e, i) => (
              <div
                key={e.coupleId}
                className="faceplate !rounded-2xl px-6 py-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <span
                    className="w-10 h-10 rounded-xl t-mono text-lg font-bold flex items-center justify-center text-[#1A130D]"
                    style={{
                      backgroundColor:
                        i === 0 ? '#E7B04A' : i === 1 ? '#C9CDD2' : i === 2 ? '#C2763F' : '#DCCFB2',
                      boxShadow: '0 0 0 1.5px #0b0805',
                    }}
                  >
                    {e.rank}º
                  </span>
                  <span className="t-wide text-2xl uppercase text-[#1A130D]">
                    {e.coupleName}
                  </span>
                </div>
                <span className="lcd lcd-flat px-4 py-1.5 t-mono text-2xl">
                  {e.score} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
