import React, { useState } from 'react';
import { Mic, Award, Check, Sparkles, UserCheck } from 'lucide-react';
import { Club, Player } from '../types/football';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';

interface PressConferenceModalProps {
  isOpen: boolean;
  type: 'pre' | 'post' | 'player_interview';
  userClub: Club;
  opponentClub: Club;
  homeGoals?: number;
  awayGoals?: number;
  isUserHome?: boolean;
  starPlayer?: Player;
  onComplete: (moraleBoost: number, fanBoost: number, summaryText: string) => void;
}

export const PressConferenceModal: React.FC<PressConferenceModalProps> = ({
  isOpen,
  type,
  userClub,
  opponentClub,
  homeGoals = 0,
  awayGoals = 0,
  isUserHome = true,
  starPlayer,
  onComplete,
}) => {
  const [answeredIndex, setAnsweredIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const userGoals = isUserHome ? homeGoals : awayGoals;
  const oppGoals = isUserHome ? awayGoals : homeGoals;
  const won = userGoals > oppGoals;
  const lost = userGoals < oppGoals;

  const preQuestions = [
    {
      journalist: 'Diario Deportiva',
      question: `Mister ${userClub.name}, se enfrentan a ${opponentClub.name}. ¿Cómo plantea este encuentro clave?`,
      options: [
        {
          text: 'Salimos a presionar arriba desde el minuto uno. Buscamos el protagonismo total.',
          moraleDelta: 3,
          fanDelta: 4,
          feedback: 'La prensa destaca su ambición ofensiva. La plantilla se muestra motivada.',
        },
        {
          text: 'Mantendremos el orden defensivo, cerrando espacios y buscando contragolpes letales.',
          moraleDelta: 2,
          fanDelta: 2,
          feedback: 'Planteamiento cauto y pragmático que gusta a la directiva.',
        },
        {
          text: 'Es un partido más. Iremos paso a paso sin relajarnos.',
          moraleDelta: 1,
          fanDelta: 1,
          feedback: 'Respuesta sobria y profesional ante los medios.',
        },
      ],
    },
    {
      journalist: 'Radio Gol',
      question: `¿Siente presión por parte de la afición tras los últimos resultados ante ${opponentClub.name}?`,
      options: [
        {
          text: 'La presión es un privilegio. Estamos listos para dar una alegría a nuestra gente.',
          moraleDelta: 4,
          fanDelta: 5,
          feedback: 'Declaración muy aplaudida por los hinchas y el club.',
        },
        {
          text: 'Nosotros nos enfocamos exclusivamente en la cancha, ajenos a la presión exterior.',
          moraleDelta: 2,
          fanDelta: 1,
          feedback: 'Postura seria que mantiene al grupo concentrado.',
        },
        {
          text: 'Trabajamos con tranquilidad. El equipo está respondiendo de gran forma.',
          moraleDelta: 2,
          fanDelta: 2,
          feedback: 'Discurso equilibrado en la sala de prensa.',
        },
      ],
    },
  ];

  const postQuestions = won
    ? [
        {
          journalist: 'Canal Fútbol',
          question: `¡Gran victoria ${userGoals}-${oppGoals} ante ${opponentClub.name}! ¿Cuál fue la clave del éxito hoy?`,
          options: [
            {
              text: 'El esfuerzo colectivo fue inmenso. Los jugadores ejecutaron el plan a la perfección.',
              moraleDelta: 5,
              fanDelta: 5,
              feedback: 'El grupo celebra el reconocimiento público del entrenador.',
            },
            {
              text: 'Tuvimos efectividad en los momentos justos. Sufrimos pero logramos los tres puntos.',
              moraleDelta: 3,
              fanDelta: 3,
              feedback: 'Análisis realista y medido que agrada a la directiva.',
            },
          ],
        },
      ]
    : lost
    ? [
        {
          journalist: 'Tribuna Libre',
          question: `Derrota dura ${userGoals}-${oppGoals} frente a ${opponentClub.name}. ¿Qué faltó en el terreno de juego?`,
          options: [
            {
              text: 'Asumo la total responsabilidad. Debemos corregir errores y trabajar el doble.',
              moraleDelta: 4,
              fanDelta: 4,
              feedback: 'Los hinchas valoran la autocrítica y el compromiso del DT.',
            },
            {
              text: 'El arbitraje y la mala fortuna nos penalizaron demasiado hoy.',
              moraleDelta: -1,
              fanDelta: -2,
              feedback: 'La polémica en sala de prensa genera titulares divididos.',
            },
          ],
        },
      ]
    : [
        {
          journalist: 'Fútbol Total',
          question: `Empate ${userGoals}-${oppGoals} en un partido intenso ante ${opponentClub.name}. ¿Satisfecho con el punto?`,
          options: [
            {
              text: 'Siempre queremos ganar, pero el equipo dejó el alma en la cancha.',
              moraleDelta: 2,
              fanDelta: 2,
              feedback: 'Mensaje positivo que refuerza la unión del plantel.',
            },
            {
              text: 'Nos llevamos un punto valioso de una cancha muy complicada.',
              moraleDelta: 2,
              fanDelta: 1,
              feedback: 'Valoración pragmática del resultado.',
            },
          ],
        },
      ];

  const playerQuestions = [
    {
      journalist: 'Zona Mixta · TV Oficial',
      question: `${starPlayer?.shortName ?? 'Estrella'}, has completado una actuación brillante hoy con ${userClub.name}. ¿Cómo valoras tu rendimiento en la cancha?`,
      options: [
        {
          text: 'Estoy disfrutando al máximo. El míster y mis compañeros me dan toda la confianza para dar mi mejor fútbol.',
          moraleDelta: 6,
          fanDelta: 5,
          feedback: `${starPlayer?.shortName ?? 'El jugador'} refuerza la química del vestuario y el compromiso con el entrenador.`,
        },
        {
          text: 'Lo importante son los tres puntos del equipo. Los elogios individuales quedan en segundo plano.',
          moraleDelta: 4,
          fanDelta: 4,
          feedback: `Humildad y liderazgo alabados por la afición y los medios internacionales.`,
        },
        {
          text: 'Sigo trabajando cada día con ambición. Sé que puedo darle aún más títulos a esta camiseta.',
          moraleDelta: 5,
          fanDelta: 6,
          feedback: `La afición ovaciona la mentalidad ganadora de su estrella.`,
        },
      ],
    },
    {
      journalist: 'Cadena Deportiva Internacional',
      question: `La grada coreó tu nombre durante todo el partido. ¿Sientes el cariño y la química con la afición?`,
      options: [
        {
          text: 'Es un orgullo inmenso escuchar a la hinchada cantar mi nombre. Este club es una familia.',
          moraleDelta: 5,
          fanDelta: 6,
          feedback: `Declaración emotiva que enamora a los hinchas de ${userClub.name}.`,
        },
        {
          text: 'Nos dejamos el alma en cada balón por la gente que nos apoya siempre.',
          moraleDelta: 4,
          fanDelta: 4,
          feedback: `Mensaje de entrega y fidelidad hacia el club.`,
        },
      ],
    },
  ];

  const questionPool =
    type === 'player_interview'
      ? playerQuestions
      : type === 'pre'
      ? preQuestions
      : postQuestions;
  const currentQ = questionPool[0];

  const handleSelect = (optIdx: number) => {
    setAnsweredIndex(optIdx);
    const opt = currentQ.options[optIdx];
    setTimeout(() => {
      onComplete(opt.moraleDelta, opt.fanDelta, opt.feedback);
      setAnsweredIndex(null);
    }, 1200);
  };

  const isPlayerType = type === 'player_interview';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl bg-[#0F1722] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#142334] to-[#0E1926] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
              {isPlayerType ? <UserCheck className="w-5 h-5 text-emerald-400" /> : <Mic className="w-5 h-5 text-sky-400" />}
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                <span>
                  {isPlayerType
                    ? 'ENTREVISTA EXCLUSIVA · ZONA MIXTA FC 27'
                    : type === 'pre'
                    ? 'RUEDA DE PRENSA PREVIA AL PARTIDO'
                    : 'RUEDA DE PRENSA POST-PARTIDO'}
                </span>
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold text-white leading-tight">
                {isPlayerType
                  ? `Entrevista a ${starPlayer?.name ?? 'Estrella'}`
                  : `${userClub.name} vs ${opponentClub.name}`}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isPlayerType && starPlayer ? (
              <PlayerAvatar player={starPlayer} club={userClub} size={36} />
            ) : (
              <ClubCrest club={userClub} size={28} />
            )}
          </div>
        </div>

        {/* Question body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Question Box */}
          <div className="p-4 rounded-xl bg-[#0B121A] border border-white/10">
            <div className="text-[11px] font-bold text-sky-400 mb-1 flex items-center gap-2">
              <span>{currentQ.journalist}</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400 font-normal">Pregunta oficial</span>
            </div>
            <p className="text-xs sm:text-sm text-white font-medium leading-relaxed">
              "{currentQ.question}"
            </p>
          </div>

          {/* Options */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {isPlayerType ? 'Respuesta del Jugador / Declaraciones:' : 'Selecciona tu respuesta como entrenador:'}
            </div>
            {currentQ.options.map((opt, idx) => {
              const isSelected = answeredIndex === idx;
              return (
                <button
                  key={idx}
                  disabled={answeredIndex !== null}
                  onClick={() => handleSelect(idx)}
                  className={`w-full p-3.5 text-left rounded-xl border transition-all text-xs font-medium cursor-pointer touch-manipulation ${
                    isSelected
                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-200'
                      : answeredIndex !== null
                      ? 'opacity-40 border-white/5 bg-white/2 text-slate-400'
                      : 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-white/20 text-slate-200 hover:text-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="leading-relaxed flex-1">"{opt.text}"</p>
                    {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                  </div>

                  {isSelected && (
                    <div className="mt-2.5 pt-2 border-t border-emerald-500/30 flex items-center justify-between text-[11px] text-emerald-300 font-semibold animate-fade-in">
                      <span>{opt.feedback}</span>
                      <span className="font-mono-num">
                        +{opt.moraleDelta} moral · +{opt.fanDelta} afición
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
