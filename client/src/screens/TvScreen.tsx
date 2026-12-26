import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { motion } from 'framer-motion';
import { Trophy, Tv } from 'lucide-react';
import { MODIFIER_META, NetworkInfoResponse, PublicRoomState } from '@shared/types';
import { BrandMark } from '../components/BrandMark';
import { ModifierBadge } from '../components/ModifierBadge';
import { TimerBar } from '../components/TimerBar';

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
        } catch {}
      }
      const url = `${base}/?room=${encodeURIComponent(room.code)}`;
      setJoinLink(url);
      try {
        const data = await QRCode.toDataURL(url, {
          width: 280,
          margin: 2,
          color: { dark: '#181311', light: '#FFFDF7' },
        });
        setQrUrl(data);
      } catch {}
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
    <div className="felt-table h-[100dvh] w-full flex flex-col p-6 overflow-hidden text-[#FFFDF7]">
      <header className="shrink-0 flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <BrandMark size={44} />
          <h1 className="font-editorial text-3xl font-black text-[#FFFDF7]">Sintonia</h1>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F4A21D] border-2 border-[#181311] text-[#181311] text-xs font-extrabold uppercase">
            <Tv className="w-3.5 h-3.5" /> Telão
          </span>
        </div>
        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#FFFDF7] border-[2.5px] border-[#181311] shadow-[4px_4px_0_#181311] text-[#181311]">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#5C524B]">
            Mesa
          </span>
          <span className="font-mono-num text-3xl font-bold tracking-[0.2em]">
            {room.code}
          </span>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex items-center justify-center">
        {room.state === 'LOBBY' && (
          <div className="grid grid-cols-2 gap-8 w-full max-w-5xl items-center">
            <div className="text-center space-y-4">
              {qrUrl && (
                <div className="card-surface p-4 rounded-3xl inline-block -rotate-1">
                  <img src={qrUrl} alt="QR" className="w-60 h-60 block" />
                </div>
              )}
              <p className="font-editorial text-xl font-bold text-[#FFFDF7]">
                Aponte a câmera do celular para entrar na mesa
              </p>
              <p className="text-sm text-[#F4A21D] font-mono-num">{joinLink}</p>
            </div>

            <div className="card-surface rounded-3xl p-6 space-y-4">
              <h2 className="font-editorial text-2xl font-black text-[#181311]">
                Casais na Mesa ({room.couples.filter((c) => c.playerIds.length === 2).length})
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {room.couples.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl bg-[#F5EFE4] border-2 border-[#181311] p-4 flex items-center justify-between"
                  >
                    <span className="font-editorial text-xl font-black text-[#181311]">
                      {c.name}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-lg border border-[#181311] font-mono-num font-bold text-sm ${
                        c.playerIds.length === 2
                          ? 'bg-[#15803D] text-[#FFFDF7]'
                          : 'bg-[#F4A21D] text-[#181311]'
                      }`}
                    >
                      {c.playerIds.length}/2
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {room.state === 'ROUND_INTRO' && round && (
          <div className="card-surface rounded-3xl p-12 text-center space-y-6 -rotate-1 max-w-2xl">
            <div className="text-8xl">{MODIFIER_META[round.modifier].emoji}</div>
            <ModifierBadge modifier={round.modifier} size="lg" />
            <p className="font-editorial text-3xl font-bold text-[#181311]">
              {MODIFIER_META[round.modifier].description}
            </p>
          </div>
        )}

        {(room.state === 'ANSWERING' || room.state === 'WAGER') && round && (
          <div className="w-full max-w-4xl space-y-6 text-center">
            <ModifierBadge modifier={round.modifier} size="lg" />
            <div className="bg-[#FFFDF7] rounded-2xl p-3 border-2 border-[#181311] shadow-[4px_4px_0_#181311]">
              <TimerBar
                startsAt={round.answerStartsAt ?? round.phaseStartedAt}
                endsAt={round.phaseEndsAt}
                getServerNow={getServerNow}
                color={MODIFIER_META[round.modifier].color}
              />
            </div>
            <div className="card-surface rounded-3xl p-10">
              <h2 className="font-editorial text-4xl sm:text-5xl font-black leading-tight text-[#181311]">
                {room.state === 'WAGER'
                  ? 'Querem apostar dobrado antes de virar a carta?'
                  : round.question?.text}
              </h2>
              {round.question?.options && (
                <div className="grid grid-cols-2 gap-4 mt-8">
                  {round.question.options.map((o, i) => (
                    <div
                      key={i}
                      className="rounded-2xl bg-[#F5EFE4] border-2 border-[#181311] py-4 px-5 font-display text-2xl font-extrabold text-[#181311]"
                    >
                      {o}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="font-mono-num text-xl font-bold text-[#F4A21D]">
              {round.votedPlayerIds.length} cartas viradas na mesa
            </p>
          </div>
        )}

        {room.state === 'REVEAL_SEQUENCE' && round && round.results[activeRevealIdx] && (
          <motion.div
            key={round.results[activeRevealIdx].coupleId}
            initial={{ scale: 0.85, opacity: 0, rotate: -2 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            className="card-surface rounded-3xl p-10 w-full max-w-3xl text-center space-y-6"
          >
            <h2 className="font-editorial text-5xl font-black text-[#181311]">
              {round.results[activeRevealIdx].coupleName}
            </h2>
            <div
              className="inline-block px-6 py-2 rounded-xl border-[3px] border-[#181311] shadow-[4px_4px_0_#181311] text-3xl font-black text-[#FFFDF7] -rotate-2"
              style={{
                backgroundColor: round.results[activeRevealIdx].matched
                  ? '#15803D'
                  : round.results[activeRevealIdx].shieldSaved
                    ? '#0F766E'
                    : '#E63946',
              }}
            >
              {round.results[activeRevealIdx].matched
                ? `MATCH! +${round.results[activeRevealIdx].pointsDelta} pts`
                : round.results[activeRevealIdx].shieldSaved
                  ? 'SALVO PELO ESCUDO!'
                  : `NÃO BATEU! (${round.results[activeRevealIdx].pointsDelta} pt)`}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {round.results[activeRevealIdx].votes.map((v) => (
                <div
                  key={v.playerId}
                  className="rounded-2xl bg-[#F5EFE4] border-2 border-[#181311] p-5"
                >
                  <div className="text-sm text-[#5C524B] font-extrabold uppercase">
                    {v.playerName} disse:
                  </div>
                  <div className="font-editorial text-3xl font-black text-[#181311] mt-1">
                    {v.chosenLabel ?? 'Tempo esgotado'}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {room.state === 'TABLE_VETO' && round?.activeVeto && (
          <div className="card-surface rounded-3xl p-10 text-center space-y-4 max-w-2xl">
            <div className="text-6xl">⚖️</div>
            <h2 className="font-editorial text-4xl font-black text-[#181311]">
              Tribunal da Mesa — {round.activeVeto.coupleName}
            </h2>
            <p className="font-mono-num text-2xl text-[#EA580C] font-bold">
              Votos: {round.activeVeto.votesCount}/{round.activeVeto.eligibleJudgesCount}
            </p>
          </div>
        )}

        {(room.state === 'LEADERBOARD' || room.state === 'GAME_OVER') && (
          <div className="w-full max-w-3xl space-y-3">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Trophy className="w-10 h-10 text-[#F4A21D]" />
              <h2 className="font-editorial text-4xl font-black text-[#FFFDF7]">
                {room.state === 'GAME_OVER' ? 'Pódio Final!' : 'Placar da Mesa'}
              </h2>
            </div>
            {room.leaderboard.map((e, i) => (
              <div
                key={e.coupleId}
                className="card-surface rounded-2xl px-6 py-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <span
                    className="w-10 h-10 rounded-xl border-2 border-[#181311] font-mono-num text-xl font-bold flex items-center justify-center text-[#181311]"
                    style={{
                      backgroundColor:
                        i === 0 ? '#F4A21D' : i === 1 ? '#D6CFC2' : i === 2 ? '#E07A5F' : '#F5EFE4',
                    }}
                  >
                    {e.rank}º
                  </span>
                  <span className="font-editorial text-2xl font-black text-[#181311]">
                    {e.coupleName}
                  </span>
                </div>
                <span className="font-mono-num text-3xl font-bold text-[#E63946]">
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
