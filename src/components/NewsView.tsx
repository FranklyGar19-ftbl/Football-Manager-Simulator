import React, { useMemo, useState } from 'react';
import { Newspaper, Award, ArrowRight, Trash2 } from 'lucide-react';
import { CareerState, NewsItem, Player } from '../types/football';
import { computeIndividualAwardRaces } from '../engine/competitionStats';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { AwardIcon } from './AwardIcon';

interface NewsViewProps {
  career: CareerState;
  onInspectPlayer: (player: Player) => void;
  onOpenAwards: () => void;
  onClearNews: () => void;
  onDeleteNewsItem?: (newsId: string) => void;
}

const TYPE_META: Record<NewsItem['type'], { label: string; color: string }> = {
  match: { label: 'Liga', color: 'text-emerald-400' },
  ucl: { label: 'UEFA Europa', color: 'text-sky-400' },
  cup: { label: 'Copa Nacional', color: 'text-amber-300' },
  transfer: { label: 'Mercado', color: 'text-purple-300' },
  award: { label: 'Premios', color: 'text-amber-400' },
  training: { label: 'Entrenamiento', color: 'text-teal-300' },
  league: { label: 'Competición', color: 'text-slate-300' },
  manager: { label: 'Entrenador', color: 'text-emerald-300' },
  retirement: { label: 'Retirada de Leyenda', color: 'text-rose-400' },
  interview: { label: 'Entrevista Exclusiva', color: 'text-sky-300' },
};

export const NewsView: React.FC<NewsViewProps> = ({
  career,
  onInspectPlayer,
  onOpenAwards,
  onClearNews,
  onDeleteNewsItem,
}) => {
  const [filter, setFilter] = useState<'all' | 'match' | 'europe_cup' | 'transfer' | 'retirement' | 'interview' | 'award'>('all');

  const filteredNews = useMemo(() => {
    return career.news.filter((n) => {
      if (filter === 'all') return true;
      if (filter === 'match') return n.type === 'match' || n.type === 'league';
      if (filter === 'europe_cup') return n.type === 'ucl' || n.type === 'cup';
      if (filter === 'transfer') return n.type === 'transfer';
      if (filter === 'retirement') return n.type === 'retirement';
      if (filter === 'interview') return n.type === 'interview';
      if (filter === 'award') return n.type === 'award';
      return true;
    });
  }, [career.news, filter]);

  const awardRaces = useMemo(() => computeIndividualAwardRaces(career), [career]);
  const goldenBootLeader = awardRaces.find((r) => r.awardId === 'golden_boot')?.candidates[0];

  const leagueLeader = useMemo(() => {
    return Object.values(career.clubs)
      .filter((c) => c.leagueId === career.activeLeagueId)
      .sort((a, b) => {
        if (b.standings.points !== a.standings.points) return b.standings.points - a.standings.points;
        return b.standings.gf - b.standings.ga - (a.standings.gf - a.standings.ga);
      })[0];
  }, [career.clubs, career.activeLeagueId]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Banner */}
      <div className="bg-[#121A24] border border-white/8 rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-sky-500/12 border border-sky-400/30 flex items-center justify-center shrink-0">
            <Newspaper className="w-5 h-5 sm:w-6 sm:h-6 text-sky-400" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-sky-400">
              Sala de Prensa · Temporada {career.seasonLabel ?? '2026/27'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Noticias y Actualidad
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Crónicas de jornadas, Champions League, Copas, mercado de fichajes y premios individuales.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'match', label: 'Liga' },
                { id: 'europe_cup', label: 'Champions / Copa' },
                { id: 'transfer', label: 'Fichajes' },
                { id: 'award', label: 'Premios' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 sm:px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                  filter === tab.id ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {career.news.length > 0 && (
            <button
              onClick={onClearNews}
              className="px-3.5 py-2 text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Borrar historial
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main News Feed */}
        <div className="lg:col-span-8 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Últimos Titulares</h3>
            <span className="text-xs text-slate-400 font-mono-num">
              {filteredNews.length} {filteredNews.length === 1 ? 'noticia' : 'noticias'}
            </span>
          </div>

          {filteredNews.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No hay noticias registradas en esta categoría todavía. Juega o simula partidos para generar crónicas.
            </div>
          ) : (
            <div className="divide-y divide-white/6">
              {filteredNews.map((item, idx) => {
                const meta = TYPE_META[item.type] ?? TYPE_META.league;
                return (
                  <article
                    key={item.id}
                    className={`p-5 transition-colors ${
                      idx === 0 ? 'bg-white/[0.02]' : 'hover:bg-white/[0.015]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11px] mb-1.5">
                      <span className={`font-semibold ${meta.color}`}>{meta.label}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400 font-mono-num">Jornada {item.matchday}</span>
                    </div>
                    <h4 className="font-display text-xl font-bold text-white leading-snug">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{item.summary}</p>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Live Season Pulse & Individual Award Race Preview */}
        <div className="lg:col-span-4 space-y-5">
          {leagueLeader && (
            <div className="bg-[#121A24] border border-white/8 rounded-xl p-5 space-y-3">
              <div className="text-xs font-semibold text-emerald-400">Pulso de la Liga</div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <ClubCrest club={leagueLeader} size={36} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{leagueLeader.name}</div>
                    <div className="text-[11px] text-slate-400">
                      Líder actual · {leagueLeader.standings.played} PJ
                    </div>
                  </div>
                </div>
                <div className="font-mono-num text-xl font-bold text-white shrink-0">
                  {leagueLeader.standings.points} pts
                </div>
              </div>
            </div>
          )}

          {/* Live Ballon d'Or & Golden Boot Watch */}
          <div className="bg-[#121A24] border border-amber-400/20 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0E151E] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-semibold text-white">Carrera por los Premios</h3>
              </div>
              <button
                onClick={onOpenAwards}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <span>Ver todos</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="divide-y divide-white/6">
              <div
                onClick={onOpenAwards}
                className="p-4 flex items-center gap-3 hover:bg-white/[0.03] cursor-pointer"
              >
                <AwardIcon awardId="ballon_dor" size={38} />
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold text-amber-300">Balón de Oro · Octubre</div>
                  <div className="text-xs font-semibold text-white">
                    Gala Oficial en Octubre
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Ganador secreto hasta la entrega en Octubre según estadísticas reales
                  </div>
                </div>
              </div>

              {goldenBootLeader && (
                <div
                  onClick={() => onInspectPlayer(goldenBootLeader.player)}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AwardIcon awardId="golden_boot" size={38} />
                    <PlayerAvatar
                      player={goldenBootLeader.player}
                      club={career.clubs[goldenBootLeader.player.clubId]}
                      size={34}
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold text-amber-300">Líder Bota de Oro</div>
                      <div className="text-xs font-semibold text-white truncate">
                        {goldenBootLeader.player.shortName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {career.clubs[goldenBootLeader.player.clubId]?.shortCode} · {goldenBootLeader.statLabel}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
