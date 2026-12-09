import React, { useEffect, useRef, useState } from 'react';
import {
  FastForward,
  Pause,
  Play,
  Volume2,
  VolumeX,
  ArrowRightLeft,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  MapPin,
  ClipboardList,
} from 'lucide-react';
import {
  createInitialMatchSim,
  extractFinalMatchStats,
  GOAL_Y_BOT,
  GOAL_Y_TOP,
  hydrateMatchSimState,
  MatchSimState,
  performLiveSubstitution,
  PITCH_H,
  PITCH_W,
  stepMatchSimulation,
} from '../engine/matchEngine';
import { simulatePenaltyShootout } from '../engine/leagueSimulator';
import { EURO_COMPETITION_META } from '../data/careerFactory';
import {
  Club,
  EuropeanCompetitionId,
  Fixture,
  FormationId,
  LiveMatchSnapshot,
  MatchEvent,
  MatchStats,
  Mentality,
  Player,
  PressingIntensity,
  TacticalStyle,
} from '../types/football';
import { soundFX } from '../utils/sound';
import { ClubCrest } from './ClubCrest';
import { ChampionsLogo } from './ChampionsLogo';
import { MatchSubsModal } from './MatchSubsModal';
import { getCupIdForLeague, getLeagueTrophyId, TROPHY_META, TrophyIcon } from './TrophyIcon';

interface MatchEngineViewProps {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  allPlayers: Record<string, Player>;
  uclTieFirstLeg?: { homeGoals: number; awayGoals: number };
  isUclDecisiveMatch?: boolean;
  initialSnapshot?: MatchSimState | null;
  difficulty?: 'facil' | 'normal' | 'dificil' | 'leyenda';
  onUpdateDifficulty?: (diff: 'facil' | 'normal' | 'dificil' | 'leyenda') => void;
  onSaveSnapshot?: (snapshot: LiveMatchSnapshot) => void;
  onMatchComplete: (
    homeGoals: number,
    awayGoals: number,
    events: MatchEvent[],
    stats: MatchStats,
    penaltiesHome?: number,
    penaltiesAway?: number
  ) => void;
}

export const MatchEngineView: React.FC<MatchEngineViewProps> = ({
  fixture,
  homeClub,
  awayClub,
  userClubId,
  allPlayers,
  uclTieFirstLeg,
  isUclDecisiveMatch = false,
  initialSnapshot,
  difficulty = 'normal',
  onUpdateDifficulty,
  onSaveSnapshot,
  onMatchComplete,
}) => {
  const userSide: 'home' | 'away' = homeClub.id === userClubId ? 'home' : 'away';
  const simRef = useRef<MatchSimState>(
    (initialSnapshot ? hydrateMatchSimState(initialSnapshot) : null) ??
      createInitialMatchSim(homeClub, awayClub, allPlayers, difficulty)
  );
  if (simRef.current && !simRef.current.difficulty) {
    simRef.current.difficulty = difficulty;
  }
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onSaveSnapshotRef = useRef(onSaveSnapshot);
  onSaveSnapshotRef.current = onSaveSnapshot;

  const [speed, setSpeed] = useState<number>(2);
  const [paused, setPaused] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(soundFX.muted);
  const [activeTab, setActiveTab] = useState<'tactics' | 'subs' | 'events'>('tactics');
  const [subsModalOpen, setSubsModalOpen] = useState<boolean>(false);
  const [subOutId, setSubOutId] = useState<string | null>(null);
  const [penalties, setPenalties] = useState<{ home: number; away: number } | null>(null);
  const [reportFilter, setReportFilter] = useState<'all' | 'goals' | 'cards' | 'offsides' | 'subs'>('all');
  const [cameraZoom, setCameraZoom] = useState<'close' | 'full'>('full');
  const cameraZoomRef = useRef<'close' | 'full'>('full');
  const cameraPosRef = useRef<{ x: number; y: number }>({ x: 460, y: 295 });
  const [, setUiTick] = useState<number>(0);

  useEffect(() => {
    soundFX.startCrowdAmbience();
    return () => {
      soundFX.stopCrowdAmbience();
    };
  }, []);

  const toggleCameraZoom = () => {
    setCameraZoom((prev) => {
      const next = prev === 'close' ? 'full' : 'close';
      cameraZoomRef.current = next;
      return next;
    });
  };

  // Sync mute state
  const toggleMute = () => {
    const next = !muted;
    soundFX.muted = next;
    setMuted(next);
  };

  // AI smart substitutions at 62' and 76'
  const aiSubDoneRef = useRef<{ first: boolean; second: boolean }>({ first: false, second: false });

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAccumulator = 0;
    let saveAccumulator = 0;
    let prevPhase = simRef.current.phase;

    const emitSnapshot = () => {
      const s = simRef.current;
      if (s.phase !== 'FULLTIME' && onSaveSnapshotRef.current) {
        onSaveSnapshotRef.current({
          fixtureId: fixture.id,
          simState: JSON.parse(JSON.stringify(s)) as MatchSimState,
          savedAt: Date.now(),
        });
      }
    };

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const sim = simRef.current;

      if (!paused && sim.phase !== 'HALFTIME' && sim.phase !== 'FULLTIME') {
        // Sub-step physics at high speeds for smooth trajectories
        const subSteps = speed >= 8 ? 4 : speed >= 4 ? 2 : 1;
        const stepDt = (rawDt * speed) / subSteps;

        for (let s = 0; s < subSteps; s++) {
          stepMatchSimulation(sim, stepDt, homeClub.name, awayClub.name, {
            onWhistle: (d) => soundFX.whistle(d),
            onKick: (p) => {
              if (speed <= 4) soundFX.kick(p);
            },
            onGoal: (scoringSide) => {
              if (scoringSide === userSide) {
                soundFX.goalFor();
              } else {
                soundFX.goalAgainst();
              }
            },
            onRedCard: () => soundFX.redCard(),
            onOffside: () => soundFX.offsideWhistle(),
          });
        }

        // AI opponent substitutions
        const aiSide: 'home' | 'away' = userSide === 'home' ? 'away' : 'home';
        const aiTeam = aiSide === 'home' ? sim.homePlayers : sim.awayPlayers;
        const aiTactics = aiSide === 'home' ? sim.homeTactics : sim.awayTactics;
        if (sim.minute >= 62 && !aiSubDoneRef.current.first) {
          aiSubDoneRef.current.first = true;
          const tired = [...aiTeam].filter((p) => !p.isGK && !p.redCard).sort((a, b) => a.stamina - b.stamina)[0];
          const subId = aiTactics.bench.find((id) => allPlayers[id] && allPlayers[id].position !== 'POR');
          if (tired && subId && allPlayers[subId]) {
            performLiveSubstitution(sim, aiSide, tired.id, allPlayers[subId]);
          }
        }
        if (sim.minute >= 76 && !aiSubDoneRef.current.second) {
          aiSubDoneRef.current.second = true;
          const tired = [...aiTeam].filter((p) => !p.isGK && !p.redCard).sort((a, b) => a.stamina - b.stamina)[0];
          const subId = aiTactics.bench.find((id) => allPlayers[id] && allPlayers[id].position !== 'POR');
          if (tired && subId && allPlayers[subId]) {
            performLiveSubstitution(sim, aiSide, tired.id, allPlayers[subId]);
          }
        }
      }

      if (sim.phase !== prevPhase) {
        prevPhase = sim.phase;
        if (sim.phase === 'HALFTIME' || sim.phase === 'GOAL_CELEBRATION') {
          emitSnapshot();
        }
      }



      saveAccumulator += rawDt;
      if (saveAccumulator >= 4.0) {
        saveAccumulator = 0;
        emitSnapshot();
      }

      drawPitchCanvas(rawDt);

      uiAccumulator += rawDt;
      if (uiAccumulator >= 0.28) {
        uiAccumulator = 0;
        setUiTick((t) => (t + 1) % 100000);
      }

      rafId = requestAnimationFrame(loop);
    };

    const drawPitchCanvas = (dtFrame: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sim = simRef.current;
      const w = canvas.width;
      const h = canvas.height;
      const padX = 28;
      const padY = 20;
      const fieldW = w - padX * 2;
      const fieldH = h - padY * 2;

      const toX = (mx: number) => padX + (mx / PITCH_W) * fieldW;
      const toY = (my: number) => padY + (my / PITCH_H) * fieldH;

      // Clear background apron before camera transform
      ctx.fillStyle = '#091410';
      ctx.fillRect(0, 0, w, h);

      // Smooth broadcast camera zoom tracking ball / goalscorer
      const isCloseCam = cameraZoomRef.current === 'close';
      const zoom = isCloseCam ? 1.38 : 1.0;
      const halfViewW = w / (2 * zoom);
      const halfViewH = h / (2 * zoom);
      const latestGoalEv = sim.events.find((e) => e.type === 'goal');
      const celebratingScorer =
        sim.phase === 'GOAL_CELEBRATION' && latestGoalEv
          ? [...sim.homePlayers, ...sim.awayPlayers].find((p) => p.id === latestGoalEv.playerId)
          : undefined;
      const focusX = toX(celebratingScorer ? celebratingScorer.x : sim.ball.x);
      const focusY = toY(celebratingScorer ? celebratingScorer.y : sim.ball.y);
      const clampedTargetX = Math.max(halfViewW, Math.min(w - halfViewW, focusX));
      const clampedTargetY = Math.max(halfViewH, Math.min(h - halfViewH, focusY));
      const lerpAlpha = Math.min(1, Math.max(0.06, dtFrame * 5.2));
      if (isCloseCam) {
        cameraPosRef.current.x += (clampedTargetX - cameraPosRef.current.x) * lerpAlpha;
        cameraPosRef.current.y += (clampedTargetY - cameraPosRef.current.y) * lerpAlpha;
      } else {
        cameraPosRef.current.x = w / 2;
        cameraPosRef.current.y = h / 2;
      }

      ctx.save();
      if (isCloseCam) {
        ctx.translate(w / 2, h / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-cameraPosRef.current.x, -cameraPosRef.current.y);
      }

      // Outer stadium apron inside world transform
      ctx.fillStyle = '#091410';
      ctx.fillRect(0, 0, w, h);

      // Mowed grass vertical stripes (12 stripes)
      const stripeCount = 12;
      const stripeW = fieldW / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#115435' : '#0E482D';
        ctx.fillRect(padX + i * stripeW, padY, stripeW + 0.5, fieldH);
      }

      // Crisp Pitch Lines
      ctx.strokeStyle = 'rgba(255,255,255,0.58)';
      ctx.lineWidth = 2;
      ctx.strokeRect(padX, padY, fieldW, fieldH);

      // Halfway line & center circle
      ctx.beginPath();
      ctx.moveTo(toX(PITCH_W / 2), padY);
      ctx.lineTo(toX(PITCH_W / 2), padY + fieldH);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(toX(PITCH_W / 2), toY(PITCH_H / 2), (9.15 / PITCH_W) * fieldW, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(toX(PITCH_W / 2), toY(PITCH_H / 2), 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Penalty boxes
      const penW = (16.5 / PITCH_W) * fieldW;
      const penH = (40.3 / PITCH_H) * fieldH;
      const penTop = toY((PITCH_H - 40.3) / 2);
      ctx.strokeRect(padX, penTop, penW, penH);
      ctx.strokeRect(padX + fieldW - penW, penTop, penW, penH);

      // 6-yard boxes
      const sixW = (5.5 / PITCH_W) * fieldW;
      const sixH = (18.3 / PITCH_H) * fieldH;
      const sixTop = toY((PITCH_H - 18.3) / 2);
      ctx.strokeRect(padX, sixTop, sixW, sixH);
      ctx.strokeRect(padX + fieldW - sixW, sixTop, sixW, sixH);

      // Goal nets
      const gTop = toY(GOAL_Y_TOP);
      const gBot = toY(GOAL_Y_BOT);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.5;
      ctx.fillRect(padX - 10, gTop, 10, gBot - gTop);
      ctx.strokeRect(padX - 10, gTop, 10, gBot - gTop);
      ctx.fillRect(padX + fieldW, gTop, 10, gBot - gTop);
      ctx.strokeRect(padX + fieldW, gTop, 10, gBot - gTop);

      // Real-life goal markers indicating which team defends each goal in current half
      const leftDefendingTeam = sim.half === 1 ? homeClub : awayClub;
      const rightDefendingTeam = sim.half === 1 ? awayClub : homeClub;
      ctx.save();
      ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.fillText(`PORTERÍA ${leftDefendingTeam.shortCode}`, padX - 4, gTop - 4);
      ctx.fillText(`PORTERÍA ${rightDefendingTeam.shortCode}`, padX + fieldW + 4, gTop - 4);
      ctx.restore();

      // Offside dashed line overlay when an offside is called
      if (sim.offsideBanner) {
        const linePx = toX(sim.offsideBanner.lineX);
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(linePx, padY);
        ctx.lineTo(linePx, padY + fieldH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(11, 17, 23, 0.9)';
        ctx.fillRect(linePx - 46, padY + 4, 92, 14);
        ctx.fillStyle = '#FCD34D';
        ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('LÍNEA F. DE JUEGO', linePx, padY + 11);
        ctx.restore();
      }

      // Ball trajectory trail
      if (sim.ball.trail.length > 1) {
        ctx.beginPath();
        sim.ball.trail.forEach((pt, idx) => {
          const px = toX(pt.x);
          const py = toY(pt.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = sim.ball.isShot ? 'rgba(250, 204, 21, 0.55)' : 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = sim.ball.isShot ? 3 : 2;
        ctx.stroke();
      }

      const scorerSet = new Set(sim.events.filter((e) => e.type === 'goal').map((e) => e.playerId));

      // Draw Players
      const drawPlayerList = (list: typeof sim.homePlayers, club: Club) => {
        const isLightKit =
          club.primaryColor.toUpperCase() === '#FFFFFF' ||
          club.primaryColor.toUpperCase() === '#F8FAFC' ||
          club.primaryColor.toUpperCase() === '#FDE100' ||
          club.primaryColor.toUpperCase() === '#FACC15';

        list.forEach((sp) => {
          if (sp.redCard) return;
          const px = toX(sp.x);
          const py = toY(sp.y);
          const isCarrier = sim.ball.carrierId === sp.id;
          const isCelebratingScorer = sim.phase === 'GOAL_CELEBRATION' && latestGoalEv?.playerId === sp.id;
          const hasScored = scorerSet.has(sp.id);
          const distToBall = Math.hypot(sp.x - sim.ball.x, sp.y - sim.ball.y);

          // Ground shadow
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(px, py + 9.5, 10.5, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Goalscorer celebration ring or ball carrier ring
          if (isCelebratingScorer) {
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(px, py, 16.5, 0, Math.PI * 2);
            ctx.stroke();
          } else if (isCarrier) {
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(px, py, 14.8, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Player kit circle
          const kitColor = sp.isGK ? '#F59E0B' : club.primaryColor;
          const numColor = sp.isGK || isLightKit ? '#0F172A' : '#FFFFFF';
          ctx.fillStyle = kitColor;
          ctx.beginPath();
          ctx.arc(px, py, 11.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = club.secondaryColor === kitColor ? '#FFFFFF' : club.secondaryColor;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Yellow card mini-indicator on shoulder
          if (sp.yellowCard) {
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(px + 7.5, py - 10.5, 4.5, 6.5);
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(px + 7.5, py - 10.5, 4.5, 6.5);
          }

          // Jersey number
          ctx.fillStyle = numColor;
          ctx.font = '700 10px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(sp.shirtNumber), px, py + 0.5);

          // Closer, always-visible clean player name label directly above token
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const labelText = hasScored ? `⚽ ${sp.shortName}` : sp.shortName;

          if (isCelebratingScorer) {
            ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
            const tagText = `¡GOL! ${sp.shortName}`;
            const tw = ctx.measureText(tagText).width + 10;
            ctx.fillStyle = 'rgba(11, 17, 23, 0.94)';
            ctx.fillRect(px - tw / 2, py - 27, tw, 13);
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(px - tw / 2, py - 27, tw, 13);
            ctx.fillStyle = '#FDE047';
            ctx.fillText(tagText, px, py - 20.5);
          } else if (isCarrier) {
            ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
            const tw = ctx.measureText(labelText).width + 8;
            ctx.fillStyle = 'rgba(11, 17, 23, 0.9)';
            ctx.fillRect(px - tw / 2, py - 24, tw, 11.5);
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
            ctx.lineWidth = 1;
            ctx.strokeRect(px - tw / 2, py - 24, tw, 11.5);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(labelText, px, py - 18.2);
          } else {
            ctx.font = distToBall < 18 ? '600 9.5px "Plus Jakarta Sans", sans-serif' : '600 8.5px "Plus Jakarta Sans", sans-serif';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(7, 17, 13, 0.94)';
            ctx.strokeText(labelText, px, py - 15.5);
            ctx.fillStyle = hasScored ? '#FDE047' : distToBall < 18 ? '#FFFFFF' : 'rgba(241, 245, 249, 0.9)';
            ctx.fillText(labelText, px, py - 15.5);
          }

          // Subtle stamina bar under player
          const barW = 16;
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.fillRect(px - barW / 2, py + 13.5, barW, 2.5);
          ctx.fillStyle = sp.stamina > 65 ? '#10B981' : sp.stamina > 45 ? '#F59E0B' : '#EF4444';
          ctx.fillRect(px - barW / 2, py + 13.5, barW * (sp.stamina / 100), 2.5);
        });
      };

      drawPlayerList(sim.homePlayers, homeClub);
      drawPlayerList(sim.awayPlayers, awayClub);

      // Draw Ball
      const bx = toX(sim.ball.x);
      const by = toY(sim.ball.y);
      const lift = sim.ball.z * 2.2;
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 3, 5.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(bx, by - lift, 5.5 + Math.min(2.5, sim.ball.z * 0.3), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      const s = simRef.current;
      if (s.phase !== 'FULLTIME' && onSaveSnapshotRef.current) {
        onSaveSnapshotRef.current({
          fixtureId: fixture.id,
          simState: JSON.parse(JSON.stringify(s)) as MatchSimState,
          savedAt: Date.now(),
        });
      }
    };
  }, [paused, speed, homeClub, awayClub, userSide, allPlayers, fixture.id]);

  const sim = simRef.current;
  const userTactics = userSide === 'home' ? sim.homeTactics : sim.awayTactics;
  const userSimPlayers = userSide === 'home' ? sim.homePlayers : sim.awayPlayers;
  const userClubObj = userSide === 'home' ? homeClub : awayClub;
  const userSubsUsed = userSide === 'home' ? sim.homeSubsUsed : sim.awaySubsUsed;

  // Auto-resolve penalty shootout once FULLTIME is reached on a tied decisive UCL or Cup knockout fixture
  useEffect(() => {
    const isSingleCup = fixture.competition === 'cup';
    if (sim.phase !== 'FULLTIME' || (!isUclDecisiveMatch && !isSingleCup) || penalties) return;
    if (uclTieFirstLeg) {
      const homeAgg = uclTieFirstLeg.awayGoals + sim.homeGoals;
      const awayAgg = uclTieFirstLeg.homeGoals + sim.awayGoals;
      if (homeAgg === awayAgg) {
        setPenalties(simulatePenaltyShootout(0.52));
      }
    } else if (sim.homeGoals === sim.awayGoals) {
      setPenalties(simulatePenaltyShootout(0.5));
    }
  }, [sim.phase, sim.homeGoals, sim.awayGoals, isUclDecisiveMatch, fixture.competition, uclTieFirstLeg, penalties]);

  const updateLiveTactics = (patch: Partial<typeof userTactics>) => {
    Object.assign(userTactics, patch);
    setUiTick((t) => t + 1);
  };

  const handleOpenSubsModal = () => {
    setPaused(true);
    setSubsModalOpen(true);
  };

  const handleCloseSubsModal = () => {
    setSubsModalOpen(false);
    if (sim.phase !== 'HALFTIME' && sim.phase !== 'FULLTIME') {
      setPaused(false);
    }
  };

  const handleInstantSimRest = () => {
    const s = simRef.current;
    while (s.phase !== 'FULLTIME') {
      if (s.phase === 'HALFTIME') s.phase = 'PRE_KICKOFF';
      stepMatchSimulation(s, 0.05, homeClub.name, awayClub.name);
    }
    setPaused(false);
    setUiTick((t) => t + 1);
  };

  const handleResumeSecondHalf = () => {
    const s = simRef.current;
    if (s.phase === 'HALFTIME') {
      s.phase = 'PRE_KICKOFF';
      s.phaseTimer = 0.4;
      setPaused(false);
      setUiTick((t) => t + 1);
    }
  };

  const handleFinishMatch = () => {
    const finalStats = extractFinalMatchStats(sim);
    onMatchComplete(
      sim.homeGoals,
      sim.awayGoals,
      sim.events,
      finalStats,
      penalties?.home,
      penalties?.away
    );
  };

  const handleModalSub = (outPlayerId: string, inPlayerId: string): boolean => {
    const inPlayer = allPlayers[inPlayerId];
    if (!inPlayer) return false;
    const ok = performLiveSubstitution(sim, userSide, outPlayerId, inPlayer);
    if (ok) {
      setUiTick((t) => t + 1);
    }
    return ok;
  };

  const handleSubIn = (inPlayerId: string) => {
    if (!subOutId) return;
    const inPlayer = allPlayers[inPlayerId];
    if (!inPlayer) return;
    const ok = performLiveSubstitution(sim, userSide, subOutId, inPlayer);
    if (ok) {
      setSubOutId(null);
      setUiTick((t) => t + 1);
    }
  };

  const mvpPlayer = [...sim.homePlayers, ...sim.awayPlayers].sort((a, b) => b.rating - a.rating)[0];
  const chronologicalEvents = [...sim.events].reverse();
  const goalEvents = chronologicalEvents.filter((e) => e.type === 'goal');
  const cardEvents = chronologicalEvents.filter((e) => e.type === 'yellow' || e.type === 'red');
  const subEventsAll = chronologicalEvents.filter((e) => e.type === 'sub');
  const latestGoalBannerEvent = sim.events.find((e) => e.type === 'goal');
  const filteredReportEvents = chronologicalEvents.filter((e) => {
    if (reportFilter === 'goals') return e.type === 'goal';
    if (reportFilter === 'cards') return e.type === 'yellow' || e.type === 'red';
    if (reportFilter === 'offsides') return e.type === 'offside';
    if (reportFilter === 'subs') return e.type === 'sub';
    return true;
  });

  const isEuroMatch =
    fixture.competition === 'ucl' || fixture.competition === 'uel' || fixture.competition === 'uecl';
  const euroCompId = (isEuroMatch ? fixture.competition : 'ucl') as EuropeanCompetitionId;
  const euroCompName = EURO_COMPETITION_META[euroCompId].name;

  const formatScorersList = (side: 'home' | 'away') => {
    const grouped = new Map<string, { name: string; mins: number[] }>();
    goalEvents
      .filter((e) => e.teamSide === side)
      .forEach((e) => {
        const key = e.playerId || e.playerName;
        if (!grouped.has(key)) grouped.set(key, { name: e.playerName, mins: [] });
        grouped.get(key)!.mins.push(e.minute);
      });
    return [...grouped.values()];
  };

  const homeScorers = formatScorersList('home');
  const awayScorers = formatScorersList('away');

  const homePassPct =
    sim.homeStats.passesAttempted > 0
      ? Math.round((sim.homeStats.passesCompleted / sim.homeStats.passesAttempted) * 100)
      : 0;
  const awayPassPct =
    sim.awayStats.passesAttempted > 0
      ? Math.round((sim.awayStats.passesCompleted / sim.awayStats.passesAttempted) * 100)
      : 0;

  const latestTwoEvents = chronologicalEvents.slice(0, 2);
  const homePressLabel =
    sim.homeTactics.pressing === 'conservadora'
      ? 'Baja'
      : sim.homeTactics.pressing === 'equilibrada'
      ? 'Media'
      : sim.homeTactics.pressing === 'alta'
      ? 'Alta'
      : 'Extrema';
  const awayPressLabel =
    sim.awayTactics.pressing === 'conservadora'
      ? 'Baja'
      : sim.awayTactics.pressing === 'equilibrada'
      ? 'Media'
      : sim.awayTactics.pressing === 'alta'
      ? 'Alta'
      : 'Extrema';
  const totalPoss = sim.homeStats.possession + sim.awayStats.possession;
  const homePossBarPct = totalPoss > 0 ? Math.round((sim.homeStats.possession / totalPoss) * 100) : 50;

  return (
    <div className="space-y-3">
      {/* Main Match Arena: Unified Broadcast Scoreboard + Pitch + Controls on Left, Stats & Sideboard on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
        {/* Primary Broadcast Column (Constrained proportionally on desktop so Scoreboard + Pitch + Controls all stay visible without distortion) */}
        <div className="lg:col-span-8">
          <div className="w-full lg:max-w-[min(100%,calc(max(300px,100dvh-295px)*1.5593))] mx-auto bg-[#121A24] border border-white/10 rounded-xl overflow-hidden shadow-xl">
            {/* 1. Symmetrical Top Broadcast Scoreboard */}
            <div className="px-2.5 sm:px-4 pt-2.5 pb-2 bg-[#141E2B]">
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
                {/* Home Team (Right-Aligned) */}
                <div className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0">
                  <div className="text-right min-w-0">
                    <div
                      className={`font-display font-bold text-white leading-tight truncate ${
                        homeClub.name.length > 16 ? 'text-xs sm:text-sm md:text-base' : 'text-sm sm:text-base md:text-lg'
                      }`}
                    >
                      {homeClub.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono-num truncate">
                      {homePressLabel} · {sim.homeTactics.formation}
                    </div>
                  </div>
                  <ClubCrest club={homeClub} size={32} className="!w-7 !h-7 sm:!w-8 sm:!h-8 shrink-0" />
                </div>

                {/* Center Score & Live Clock */}
                <div className="flex flex-col items-center justify-center px-2 sm:px-3.5 py-1 bg-[#0B1117] border border-white/15 rounded-lg min-w-[72px] sm:min-w-[96px] shrink-0">
                  <div className="font-mono-num text-xl sm:text-2xl font-bold text-white leading-none tracking-tight">
                    {sim.homeGoals} - {sim.awayGoals}
                  </div>
                  <div className="font-mono-num text-[10px] font-semibold text-emerald-400 mt-0.5 whitespace-nowrap">
                    {sim.phase === 'HALFTIME'
                      ? 'Descanso'
                      : sim.phase === 'FULLTIME'
                      ? 'Final'
                      : paused
                      ? `Pausa ${sim.minute}'`
                      : sim.half === 2
                      ? `2T · ${sim.minute}'`
                      : `1T · ${sim.minute}'`}
                  </div>
                  {uclTieFirstLeg && (
                    <div className="font-mono-num text-[9px] text-sky-300 leading-tight whitespace-nowrap">
                      Glob. {uclTieFirstLeg.awayGoals + sim.homeGoals}-{uclTieFirstLeg.homeGoals + sim.awayGoals}
                    </div>
                  )}
                </div>

                {/* Away Team (Left-Aligned) */}
                <div className="flex items-center justify-start gap-1.5 sm:gap-2 min-w-0">
                  <ClubCrest club={awayClub} size={32} className="!w-7 !h-7 sm:!w-8 sm:!h-8 shrink-0" />
                  <div className="text-left min-w-0">
                    <div
                      className={`font-display font-bold text-white leading-tight truncate ${
                        awayClub.name.length > 16 ? 'text-xs sm:text-sm md:text-base' : 'text-sm sm:text-base md:text-lg'
                      }`}
                    >
                      {awayClub.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono-num truncate">
                      {sim.awayTactics.formation} · {awayPressLabel}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Live Possession Bar directly below Scoreboard */}
              <div className="mt-2 pt-1.5 border-t border-white/8">
                <div className="flex items-center justify-between text-[11px] leading-none mb-1">
                  <span className="font-mono-num font-bold text-amber-300">
                    {sim.homeStats.possession}%
                  </span>
                  <span className="text-[10px] font-medium text-slate-300 tracking-wide">
                    Posesión de pelota
                  </span>
                  <span className="font-mono-num font-bold text-emerald-400">
                    {sim.awayStats.possession}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${homePossBarPct}%` }}
                  />
                  <div
                    className="h-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${100 - homePossBarPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 3. Compact 2-Column Info Strip: Latest Events (Left) & Competition / Stadium (Right) */}
            <div className="grid grid-cols-12 border-t border-white/10 bg-[#18222F] text-[11px]">
              {/* Left Info Cell: Latest Match Events / Scorers or "Sin eventos" */}
              <div className="col-span-7 px-3 py-1.5 border-r border-white/10 flex flex-col justify-center min-h-[46px]">
                {latestTwoEvents.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 text-slate-400 py-0.5">
                    <ClipboardList className="w-4 h-4 text-slate-500 shrink-0" />
                    <span className="font-medium">Sin eventos</span>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {latestTwoEvents.map((ev, idx) => {
                      const tag =
                        ev.type === 'goal'
                          ? '⚽ GOL'
                          : ev.type === 'yellow'
                          ? '🟨 AMARILLA'
                          : ev.type === 'red'
                          ? '🟥 ROJA'
                          : ev.type === 'offside'
                          ? '🚩 F. JUEGO'
                          : ev.type === 'sub'
                          ? '🔄 CAMBIO'
                          : ev.type === 'save'
                          ? '🧤 PARADA'
                          : '💥 PALO';
                      const tagCls =
                        ev.type === 'goal'
                          ? 'text-emerald-400'
                          : ev.type === 'yellow' || ev.type === 'offside'
                          ? 'text-amber-300'
                          : ev.type === 'red'
                          ? 'text-rose-400'
                          : 'text-sky-300';
                      const sideCode = ev.teamSide === 'home' ? homeClub.shortCode : awayClub.shortCode;
                      return (
                        <div key={idx} className="flex items-center gap-1.5 truncate leading-tight">
                          <span className="font-mono-num font-bold text-slate-300 shrink-0">{ev.minute}'</span>
                          <span className={`font-bold shrink-0 ${tagCls}`}>{tag}</span>
                          <span className="text-slate-200 truncate">
                            {ev.playerName} ({sideCode})
                          </span>
                        </div>
                      );
                    })}
                    {(homeScorers.length > 0 || awayScorers.length > 0) && (
                      <div className="text-[10px] text-slate-400 truncate">
                        {[
                          ...homeScorers.map((s) => `${s.name} ${s.mins.map((m) => `${m}'`).join(',')}`),
                          ...awayScorers.map((s) => `${s.name} ${s.mins.map((m) => `${m}'`).join(',')}`),
                        ].join(' · ')}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Info Cell: Competition + Stadium */}
              <div className="col-span-5 px-2.5 sm:px-3 py-1.5 flex flex-col justify-center items-end text-right min-w-0">
                <div className="flex items-center justify-end gap-1.5 max-w-full">
                  {isEuroMatch ? (
                    euroCompId === 'ucl' ? (
                      <ChampionsLogo size={14} />
                    ) : (
                      <TrophyIcon trophyId={euroCompId} size={14} />
                    )
                  ) : fixture.competition === 'cup' ? (
                    <TrophyIcon trophyId={getCupIdForLeague(fixture.leagueId)} size={14} />
                  ) : (
                    <TrophyIcon trophyId={getLeagueTrophyId(fixture.leagueId)} size={14} />
                  )}
                  <span
                    className={`font-semibold truncate ${
                      isEuroMatch
                        ? euroCompId === 'uel'
                          ? 'text-orange-300'
                          : euroCompId === 'uecl'
                          ? 'text-emerald-300'
                          : 'text-sky-300'
                        : fixture.competition === 'cup'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {isEuroMatch
                      ? `${euroCompName} · ${fixture.uclRoundName ?? `J${fixture.matchday}`}`
                      : fixture.competition === 'cup'
                      ? `${TROPHY_META[getCupIdForLeague(fixture.leagueId)].title}`
                      : `Liga · Jornada ${fixture.matchday}`}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-1 text-[10px] text-slate-300 max-w-full mt-0.5">
                  <span className="truncate">{homeClub.stadium}</span>
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                </div>
              </div>
            </div>

            {/* 4. Full 2D Pitch Canvas locked to exact 920:590 aspect ratio (Zero Distortion) */}
            <div className="relative bg-[#091410] border-t border-white/10 w-full overflow-hidden">
              <canvas
                ref={canvasRef}
                width={920}
                height={590}
                className="w-full h-auto block aspect-[920/590]"
              />

              {/* Offside Alert Banner */}
              {sim.offsideBanner && sim.phase === 'PLAYING' && (
                <div className="absolute inset-x-0 top-3 flex justify-center pointer-events-none px-4">
                  <div className="bg-[#0B1117]/95 border border-amber-400/75 px-3.5 sm:px-4 py-1.5 rounded-xl shadow-xl flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5">
                    <span className="text-[11px] font-bold text-amber-400 tracking-wide uppercase">
                      ¡FUERA DE JUEGO!
                    </span>
                    <span className="text-[11px] font-semibold text-white">
                      {sim.offsideBanner.playerName} ({sim.offsideBanner.teamName}) · {sim.offsideBanner.minute}'
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-300">
                      · Balón para {sim.offsideBanner.side === 'home' ? awayClub.name : homeClub.name}
                    </span>
                  </div>
                </div>
              )}

              {/* Goal Celebration Banner */}
              {sim.phase === 'GOAL_CELEBRATION' && sim.lastGoalBanner && (
                <div className="absolute inset-x-0 top-4 flex justify-center pointer-events-none px-4">
                  <div className="bg-[#0B1117]/95 border border-emerald-400 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3.5">
                    <ClubCrest
                      club={sim.lastGoalBanner.side === 'home' ? homeClub : awayClub}
                      size={38}
                    />
                    <div className="text-left">
                      <div className="font-display text-xl sm:text-2xl font-bold text-emerald-400 tracking-wide leading-none">
                        ¡GOL DE {sim.lastGoalBanner.team.toUpperCase()}!
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-white mt-1">
                        Marcó:{' '}
                        <span className="text-amber-300">
                          {latestGoalBannerEvent?.playerName ?? sim.lastGoalBanner.scorer}
                        </span>{' '}
                        <span className="font-mono-num text-emerald-400">
                          · {sim.lastGoalBanner.minute}'
                        </span>
                        {latestGoalBannerEvent?.assistPlayerName && (
                          <span className="text-xs font-normal text-slate-300 ml-1.5">
                            (Asist: {latestGoalBannerEvent.assistPlayerName})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Half-Time Overlay */}
              {sim.phase === 'HALFTIME' && !subsModalOpen && (
                <div className="absolute inset-0 bg-[#0B1117]/80 backdrop-blur-sm flex items-center justify-center p-4">
                  <div className="bg-[#121A24] border border-white/15 rounded-xl p-5 max-w-md w-full text-center space-y-3.5">
                    <div className="text-xs font-semibold text-amber-400">
                      Descanso · 45'
                    </div>
                    <div className="flex items-center justify-center gap-6">
                      <div className="flex flex-col items-center gap-1">
                        <ClubCrest club={homeClub} size={38} />
                        <span className="text-xs font-semibold text-white">{homeClub.shortCode}</span>
                      </div>
                      <div className="font-mono-num text-3xl font-bold text-white">
                        {sim.homeGoals} - {sim.awayGoals}
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <ClubCrest club={awayClub} size={38} />
                        <span className="text-xs font-semibold text-white">{awayClub.shortCode}</span>
                      </div>
                    </div>
                    <div className="bg-emerald-500/10 border border-emerald-400/30 rounded-lg px-3 py-1.5 text-[11px] font-medium text-emerald-300">
                      🔄 Cambio de porterías activo: los equipos atacan hacia el lado opuesto en el 2º tiempo como en la vida real.
                    </div>
                    <p className="text-xs text-slate-400">
                      Ajusta la táctica o abre la ventana de cambios antes de la segunda parte.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        onClick={handleOpenSubsModal}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold bg-sky-500/15 border border-sky-400/45 hover:bg-sky-500/25 text-sky-300 rounded-lg transition-colors cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>Cambios ({userSubsUsed}/5)</span>
                      </button>
                      <button
                        onClick={handleResumeSecondHalf}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Iniciar 2ª Parte</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 5. Bottom Match Controls Bar directly below the 2D Pitch */}
            <div className="px-3 py-2 bg-[#141E2B] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                {sim.phase !== 'FULLTIME' && (
                  <button
                    onClick={handleOpenSubsModal}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-sky-500/15 border border-sky-400/45 hover:bg-sky-500/25 text-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>Cambios ({userSubsUsed}/5)</span>
                  </button>
                )}
                <button
                  onClick={toggleCameraZoom}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#0B1117] border border-white/10 hover:border-white/25 text-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {cameraZoom === 'close' ? (
                    <ZoomOut className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <ZoomIn className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span className="hidden sm:inline">
                    {cameraZoom === 'close' ? 'Cámara: Cerca' : 'Cámara: Completa'}
                  </span>
                  <span className="sm:hidden">{cameraZoom === 'close' ? 'Cerca' : 'Completa'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 ml-auto">
                {sim.phase === 'HALFTIME' ? (
                  <button
                    onClick={handleResumeSecondHalf}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Iniciar 2ª Parte</span>
                  </button>
                ) : sim.phase !== 'FULLTIME' ? (
                  <>
                    <button
                      onClick={() => {
                        const nextPaused = !paused;
                        setPaused(nextPaused);
                        if (nextPaused && sim.phase !== 'FULLTIME' && onSaveSnapshotRef.current) {
                          onSaveSnapshotRef.current({
                            fixtureId: fixture.id,
                            simState: JSON.parse(JSON.stringify(sim)) as MatchSimState,
                            savedAt: Date.now(),
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#0B1117] border border-white/10 hover:border-white/25 text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {paused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">{paused ? 'Reanudar' : 'Pausa'}</span>
                    </button>

                    <div className="flex items-center gap-0.5 p-0.5 bg-[#0B1117] border border-white/10 rounded-lg shrink-0">
                      {[1, 2, 4, 8].map((spd) => (
                        <button
                          key={spd}
                          onClick={() => {
                            setSpeed(spd);
                            setPaused(false);
                          }}
                          className={`px-2 py-1 text-[11px] font-mono-num font-semibold rounded transition-colors cursor-pointer ${
                            speed === spd && !paused
                              ? 'bg-emerald-500 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={handleInstantSimRest}
                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      title="Simular hasta el pitido final"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>Simular Resto</span>
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleFinishMatch}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Guardar y Continuar</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    const next = !muted;
                    soundFX.muted = next;
                    setMuted(next);
                    if (!next) {
                      soundFX.resumeIfSuspended();
                      soundFX.startCrowdAmbience();
                      soundFX.whistle(false);
                    } else {
                      soundFX.stopCrowdAmbience();
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors shrink-0 cursor-pointer ${
                    !muted
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                      : 'bg-[#0B1117] border-white/10 text-slate-400 hover:text-white'
                  }`}
                  title={muted ? 'Activar ambiente de afición Camp Nou' : 'Silenciar sonido'}
                >
                  {!muted ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{!muted ? 'Camp Nou' : 'Silenciado'}</span>
                </button>

                {onUpdateDifficulty && (
                  <div className="flex items-center gap-0.5 p-0.5 bg-[#0B1117] border border-white/10 rounded-lg shrink-0">
                    <span className="text-[10px] text-slate-400 px-1 hidden md:inline">Dif:</span>
                    {(['facil', 'normal', 'dificil', 'leyenda'] as const).map((diff) => (
                      <button
                        key={diff}
                        onClick={() => {
                          onUpdateDifficulty(diff);
                          if (simRef.current) simRef.current.difficulty = diff;
                          setUiTick((t) => t + 1);
                        }}
                        className={`px-1.5 py-0.5 text-[10px] font-semibold capitalize rounded transition-colors cursor-pointer ${
                          (sim.difficulty ?? difficulty) === diff
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title={`Dificultad: ${diff}`}
                      >
                        {diff === 'facil' ? 'Fác' : diff === 'normal' ? 'Norm' : diff === 'dificil' ? 'Dif' : 'Ley'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Match Stats Strip below the Broadcast Frame */}
          <div className="mt-3 w-full lg:max-w-[min(100%,calc(max(300px,100dvh-295px)*1.5593))] mx-auto bg-[#121A24] border border-white/8 rounded-xl p-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div>
                <div className="text-[11px] text-slate-400">Posesión</div>
                <div className="font-mono-num text-sm font-bold text-white mt-0.5">
                  {sim.homeStats.possession}% - {sim.awayStats.possession}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Tiros (A puerta)</div>
                <div className="font-mono-num text-sm font-bold text-white mt-0.5">
                  {sim.homeStats.shots} ({sim.homeStats.shotsOnTarget}) - {sim.awayStats.shots} ({sim.awayStats.shotsOnTarget})
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Goles Esperados (xG)</div>
                <div className="font-mono-num text-sm font-bold text-emerald-400 mt-0.5">
                  {sim.homeStats.xg.toFixed(2)} - {sim.awayStats.xg.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Córners / F. Juego</div>
                <div className="font-mono-num text-sm font-bold text-white mt-0.5">
                  {sim.homeStats.corners}/{sim.homeStats.offsides ?? 0} - {sim.awayStats.corners}/{sim.awayStats.offsides ?? 0}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Time Post-Match Report Modal (shown over screen when FULLTIME) */}
        {sim.phase === 'FULLTIME' && (
          <div className="fixed inset-0 z-30 bg-[#0B1117]/88 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
            <div className="bg-[#121A24] border border-white/15 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
              {/* Report Top Score Banner */}
              <div className="p-5 sm:p-6 border-b border-white/10 bg-[#0E151E] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-emerald-400">
                    {isEuroMatch && (
                      euroCompId === 'ucl' ? <ChampionsLogo size={20} /> : <TrophyIcon trophyId={euroCompId} size={20} />
                    )}
                    {fixture.competition === 'cup' && (
                      <TrophyIcon trophyId={getCupIdForLeague(fixture.leagueId)} size={20} />
                    )}
                    <span>
                      {isEuroMatch
                        ? `${euroCompName} · ${fixture.uclRoundName ?? `Jornada ${fixture.matchday}`}`
                        : fixture.competition === 'cup'
                        ? `${TROPHY_META[getCupIdForLeague(fixture.leagueId)].title} · ${fixture.cupRoundName ?? 'Eliminatoria'}`
                        : `Acta Final del Partido · Jornada ${fixture.matchday}`}
                    </span>
                  </div>
                  <span className="text-slate-400">{homeClub.stadium}</span>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
                  <div className="flex items-center justify-end gap-2.5 sm:gap-3 min-w-0">
                    <div className="text-right min-w-0">
                      <div
                        className={`font-display font-bold text-white leading-tight text-balance ${
                          homeClub.name.length > 17
                            ? 'text-sm sm:text-lg md:text-xl'
                            : 'text-base sm:text-xl md:text-2xl'
                        }`}
                      >
                        {homeClub.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num whitespace-nowrap">
                        Local · {sim.homeTactics.formation}
                      </div>
                    </div>
                    <ClubCrest club={homeClub} size={44} className="shrink-0" />
                  </div>

                  <div className="px-4 sm:px-5 py-2.5 bg-[#0B1117] border border-white/15 rounded-xl text-center shrink-0">
                    <div className="font-mono-num text-3xl sm:text-4xl font-bold text-white leading-none">
                      {sim.homeGoals} - {sim.awayGoals}
                    </div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 mt-1 whitespace-nowrap">
                      Final · 90'
                    </div>
                  </div>

                  <div className="flex items-center justify-start gap-2.5 sm:gap-3 min-w-0">
                    <ClubCrest club={awayClub} size={44} className="shrink-0" />
                    <div className="text-left min-w-0">
                      <div
                        className={`font-display font-bold text-white leading-tight text-balance ${
                          awayClub.name.length > 17
                            ? 'text-sm sm:text-lg md:text-xl'
                            : 'text-base sm:text-xl md:text-2xl'
                        }`}
                      >
                        {awayClub.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num whitespace-nowrap">
                        Visitante · {sim.awayTactics.formation}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Aggregate / Penalties / MVP Strip */}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {uclTieFirstLeg && (
                    <div className="text-xs text-sky-300 bg-sky-500/10 border border-sky-400/25 rounded-lg py-1.5 px-3 font-mono-num">
                      Global Eliminatoria: {homeClub.shortCode} {uclTieFirstLeg.awayGoals + sim.homeGoals} - {uclTieFirstLeg.homeGoals + sim.awayGoals} {awayClub.shortCode}
                    </div>
                  )}
                  {penalties && (
                    <div className="text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-lg py-1.5 px-3 font-mono-num">
                      Tanda de Penaltis: {homeClub.shortCode} {penalties.home} - {penalties.away} {awayClub.shortCode}
                    </div>
                  )}
                  {mvpPlayer && (
                    <div className="text-xs text-slate-300 bg-[#0B1117] border border-white/10 rounded-lg py-1.5 px-3">
                      MVP: <span className="font-semibold text-white">{mvpPlayer.shortName}</span>{' '}
                      <span className="font-mono-num text-emerald-400 font-bold">({mvpPlayer.rating.toFixed(1)})</span>
                    </div>
                  )}
                </div>

                {/* Quick Match Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div className="bg-[#0B1117] border border-white/8 rounded-lg py-2 px-3 text-center">
                    <div className="text-[10px] text-slate-400">Goles</div>
                    <div className="font-mono-num text-sm font-bold text-emerald-400">{goalEvents.length}</div>
                  </div>
                  <div className="bg-[#0B1117] border border-white/8 rounded-lg py-2 px-3 text-center">
                    <div className="text-[10px] text-slate-400">Tarjetas</div>
                    <div className="font-mono-num text-sm font-bold text-amber-400">{cardEvents.length}</div>
                  </div>
                  <div className="bg-[#0B1117] border border-white/8 rounded-lg py-2 px-3 text-center">
                    <div className="text-[10px] text-slate-400">Cambios</div>
                    <div className="font-mono-num text-sm font-bold text-sky-400">{subEventsAll.length}</div>
                  </div>
                  <div className="bg-[#0B1117] border border-white/8 rounded-lg py-2 px-3 text-center">
                    <div className="text-[10px] text-slate-400">Posesión</div>
                    <div className="font-mono-num text-sm font-bold text-white">
                      {sim.homeStats.possession}% / {sim.awayStats.possession}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Report Body: Events Log + Complete Match Statistics */}
              <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Left Column: Chronological Events */}
                <div className="bg-[#0B1117] border border-white/8 rounded-xl p-4 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/8">
                    <h3 className="font-display text-sm font-bold text-white">
                      Eventos del Partido ({filteredReportEvents.length})
                    </h3>
                    <div className="flex items-center gap-1 p-0.5 bg-[#121A24] border border-white/10 rounded-lg text-[11px]">
                      {(
                        [
                          { id: 'all', label: 'Todo' },
                          { id: 'goals', label: 'Goles' },
                          { id: 'cards', label: 'Tarjetas' },
                          { id: 'offsides', label: 'F. Juego' },
                          { id: 'subs', label: 'Cambios' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setReportFilter(f.id)}
                          className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                            reportFilter === f.id
                              ? 'bg-emerald-500 text-slate-950 font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {filteredReportEvents.length === 0 ? (
                      <p className="text-xs text-slate-400 py-8 text-center">
                        No se registraron incidencias en esta categoría.
                      </p>
                    ) : (
                      filteredReportEvents.map((ev, idx) => {
                        const teamShort = ev.teamSide === 'home' ? homeClub.shortCode : awayClub.shortCode;
                        const badgeColor =
                          ev.type === 'goal'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
                            : ev.type === 'yellow'
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/35'
                            : ev.type === 'red'
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/35'
                            : ev.type === 'offside'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                            : ev.type === 'sub'
                            ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                            : ev.type === 'save'
                            ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35'
                            : 'bg-orange-500/15 text-orange-300 border-orange-500/35';
                        const badgeLabel =
                          ev.type === 'goal'
                            ? 'GOL'
                            : ev.type === 'yellow'
                            ? 'AMARILLA'
                            : ev.type === 'red'
                            ? 'ROJA'
                            : ev.type === 'offside'
                            ? 'F. JUEGO'
                            : ev.type === 'sub'
                            ? 'CAMBIO'
                            : ev.type === 'save'
                            ? 'PARADA'
                            : 'PALO';

                        return (
                          <div
                            key={idx}
                            className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#121A24] border border-white/6 text-xs"
                          >
                            <span className="font-mono-num font-bold text-emerald-400 w-7 shrink-0 pt-0.5">
                              {ev.minute}'
                            </span>
                            <span className="font-mono-num text-[10px] font-bold text-slate-300 bg-white/6 px-1.5 py-0.5 rounded shrink-0 mt-0.5">
                              {teamShort}
                            </span>
                            <div className="min-w-0 flex-1">
                              <span
                                className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded border mr-1.5 ${badgeColor}`}
                              >
                                {badgeLabel}
                              </span>
                              <span className="text-slate-200 leading-relaxed">{ev.description}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right Column: Complete Match Stats Comparison */}
                <div className="bg-[#0B1117] border border-white/8 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between pb-3 border-b border-white/8">
                    <span className="text-xs font-bold text-white">{homeClub.shortCode}</span>
                    <h3 className="font-display text-sm font-bold text-slate-200">
                      Estadísticas del Partido
                    </h3>
                    <span className="text-xs font-bold text-white">{awayClub.shortCode}</span>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        label: 'Posesión',
                        homeVal: sim.homeStats.possession,
                        awayVal: sim.awayStats.possession,
                        homeText: `${sim.homeStats.possession}%`,
                        awayText: `${sim.awayStats.possession}%`,
                      },
                      {
                        label: 'Tiros Totales',
                        homeVal: sim.homeStats.shots,
                        awayVal: sim.awayStats.shots,
                        homeText: String(sim.homeStats.shots),
                        awayText: String(sim.awayStats.shots),
                      },
                      {
                        label: 'Tiros a Puerta',
                        homeVal: sim.homeStats.shotsOnTarget,
                        awayVal: sim.awayStats.shotsOnTarget,
                        homeText: String(sim.homeStats.shotsOnTarget),
                        awayText: String(sim.awayStats.shotsOnTarget),
                      },
                      {
                        label: 'Goles Esperados (xG)',
                        homeVal: sim.homeStats.xg,
                        awayVal: sim.awayStats.xg,
                        homeText: sim.homeStats.xg.toFixed(2),
                        awayText: sim.awayStats.xg.toFixed(2),
                      },
                      {
                        label: 'Pases Completados',
                        homeVal: sim.homeStats.passesCompleted,
                        awayVal: sim.awayStats.passesCompleted,
                        homeText: `${sim.homeStats.passesCompleted} (${homePassPct}%)`,
                        awayText: `${sim.awayStats.passesCompleted} (${awayPassPct}%)`,
                      },
                      {
                        label: 'Córners',
                        homeVal: sim.homeStats.corners,
                        awayVal: sim.awayStats.corners,
                        homeText: String(sim.homeStats.corners),
                        awayText: String(sim.awayStats.corners),
                      },
                      {
                        label: 'Entradas',
                        homeVal: sim.homeStats.tackles,
                        awayVal: sim.awayStats.tackles,
                        homeText: String(sim.homeStats.tackles),
                        awayText: String(sim.awayStats.tackles),
                      },
                      {
                        label: 'Faltas',
                        homeVal: sim.homeStats.fouls,
                        awayVal: sim.awayStats.fouls,
                        homeText: String(sim.homeStats.fouls),
                        awayText: String(sim.awayStats.fouls),
                      },
                      {
                        label: 'Fueras de Juego',
                        homeVal: sim.homeStats.offsides ?? 0,
                        awayVal: sim.awayStats.offsides ?? 0,
                        homeText: String(sim.homeStats.offsides ?? 0),
                        awayText: String(sim.awayStats.offsides ?? 0),
                      },
                    ].map((row) => {
                      const total = row.homeVal + row.awayVal;
                      const homePct = total > 0 ? (row.homeVal / total) * 100 : 50;
                      const awayPct = total > 0 ? (row.awayVal / total) * 100 : 50;
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono-num font-semibold text-white">{row.homeText}</span>
                            <span className="text-[11px] text-slate-400">{row.label}</span>
                            <span className="font-mono-num font-semibold text-white">{row.awayText}</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden flex gap-0.5">
                            <div
                              className="h-full bg-emerald-400 rounded-l-full transition-all"
                              style={{ width: `${homePct}%` }}
                            />
                            <div
                              className="h-full bg-sky-400 rounded-r-full transition-all"
                              style={{ width: `${awayPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Report Footer CTA */}
              <div className="px-5 sm:px-6 pb-5 sm:pb-6">
                <button
                  onClick={handleFinishMatch}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Guardar Resultado y Volver al Club</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Right Sideboard: Live Tactics, Live Subs, Live Events */}
        <div className="lg:col-span-4 bg-[#121A24] border border-white/8 rounded-xl overflow-hidden">
          <div className="grid grid-cols-3 border-b border-white/10 bg-[#0E151E]">
            <button
              onClick={() => setActiveTab('tactics')}
              className={`py-3 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'tactics'
                  ? 'text-emerald-400 border-b-2 border-emerald-400 bg-white/5'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Pizarra Vivo
            </button>
            <button
              onClick={() => setActiveTab('subs')}
              className={`py-3 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'subs'
                  ? 'text-emerald-400 border-b-2 border-emerald-400 bg-white/5'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Cambios ({userSubsUsed}/5)
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`py-3 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'events'
                  ? 'text-emerald-400 border-b-2 border-emerald-400 bg-white/5'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Crónica ({sim.events.length})
            </button>
          </div>

          <div className="p-3.5 sm:p-4 max-h-[420px] lg:max-h-[540px] overflow-y-auto">
            {activeTab === 'tactics' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                    Mentalidad en Vivo
                  </label>
                  <div className="grid grid-cols-5 gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg">
                    {(['ultradefensiva', 'defensiva', 'equilibrada', 'ofensiva', 'ultraofensiva'] as Mentality[]).map((m) => (
                      <button
                        key={m}
                        onClick={() => updateLiveTactics({ mentality: m })}
                        className={`py-1.5 text-[10px] font-medium rounded transition-colors truncate cursor-pointer ${
                          userTactics.mentality === m
                            ? 'bg-emerald-500 text-slate-950 font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {m === 'ultradefensiva' ? 'U-Def' : m === 'defensiva' ? 'Def' : m === 'equilibrada' ? 'Equil' : m === 'ofensiva' ? 'Ofen' : 'U-Of'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                    Cambiar Dibujo Táctico
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['4-3-3', '4-2-3-1', '4-4-2', '3-5-2', '5-3-2', '4-1-4-1'] as FormationId[]).map((fId) => (
                      <button
                        key={fId}
                        onClick={() => updateLiveTactics({ formation: fId })}
                        className={`py-2 text-xs font-mono-num font-semibold rounded-lg border transition-colors cursor-pointer ${
                          userTactics.formation === fId
                            ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-400'
                            : 'bg-[#0B1117] border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {fId}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                    Estilo de Juego
                  </label>
                  <div className="space-y-1">
                    {(
                      [
                        { id: 'posesion', label: 'Posesión' },
                        { id: 'contraataque', label: 'Contraataque' },
                        { id: 'presion_alta', label: 'Presión Alta' },
                        { id: 'bandas', label: 'Por Bandas' },
                        { id: 'directo', label: 'Balón Directo' },
                      ] as { id: TacticalStyle; label: string }[]
                    ).map((s) => (
                      <button
                        key={s.id}
                        onClick={() => updateLiveTactics({ style: s.id })}
                        className={`w-full text-left px-3 py-2 text-xs rounded-lg border transition-colors cursor-pointer ${
                          userTactics.style === s.id
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-white font-semibold'
                            : 'bg-[#0B1117] border-white/5 text-slate-300 hover:border-white/20'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                    Intensidad de Presión
                  </label>
                  <div className="grid grid-cols-4 gap-1 p-1 bg-[#0B1117] border border-white/10 rounded-lg">
                    {(['conservadora', 'equilibrada', 'alta', 'extrema'] as PressingIntensity[]).map((pr) => (
                      <button
                        key={pr}
                        onClick={() => updateLiveTactics({ pressing: pr })}
                        className={`py-1.5 text-[11px] capitalize rounded transition-colors cursor-pointer ${
                          userTactics.pressing === pr
                            ? 'bg-white/15 text-white font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {pr === 'conservadora' ? 'Baja' : pr === 'equilibrada' ? 'Media' : pr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'subs' && (
              <div className="space-y-4">
                <button
                  onClick={handleOpenSubsModal}
                  className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold bg-sky-500/15 border border-sky-400/40 hover:bg-sky-500/25 text-sky-300 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Abrir Ventana Táctica de Cambios</span>
                </button>
                <div className="text-xs text-slate-400">
                  {subOutId
                    ? 'Ahora elige un suplente del banquillo para entrar al campo:'
                    : '1. Selecciona un titular en el campo para sustituirlo:'}
                </div>

                <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                  {userSimPlayers.map((sp) => (
                    <button
                      key={sp.id}
                      onClick={() => setSubOutId(sp.id === subOutId ? null : sp.id)}
                      disabled={userSubsUsed >= 5 || sp.redCard}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        subOutId === sp.id
                          ? 'bg-rose-500/15 border-rose-500/50 text-white'
                          : 'bg-[#0B1117] border-white/5 text-slate-200 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-num text-slate-400">#{sp.shirtNumber}</span>
                        <span className="font-medium truncate">{sp.shortName}</span>
                        <span className="text-[10px] text-slate-400">{sp.player.position}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono-num shrink-0">
                        <span
                          className={
                            sp.stamina > 65 ? 'text-emerald-400' : sp.stamina > 45 ? 'text-amber-400' : 'text-rose-400'
                          }
                        >
                          {Math.round(sp.stamina)}%
                        </span>
                        <span className="text-sky-400 font-semibold">{sp.rating.toFixed(1)}</span>
                      </div>
                    </button>
                  ))}
                </div>

                {subOutId && (
                  <div className="pt-3 border-t border-white/10 space-y-1.5">
                    <div className="text-[11px] font-semibold text-emerald-400">
                      Banquillo Disponible ({userTactics.bench.length})
                    </div>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {userTactics.bench.map((bid) => {
                        const bp = allPlayers[bid];
                        if (!bp) return null;
                        return (
                          <button
                            key={bp.id}
                            onClick={() => handleSubIn(bp.id)}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/35 hover:bg-emerald-500/20 text-xs text-white cursor-pointer"
                          >
                            <span>
                              #{bp.shirtNumber} {bp.shortName} ({bp.position})
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-mono-num font-bold text-emerald-400">
                              {bp.overall}
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'events' && (
              <div className="space-y-2">
                {sim.events.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    El partido acaba de comenzar. Las jugadas clave aparecerán aquí en tiempo real.
                  </p>
                ) : (
                  sim.events.map((ev, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-2 rounded-lg bg-[#0B1117] border border-white/5 text-xs flex items-start gap-2.5"
                    >
                      <span className="font-mono-num font-bold text-emerald-400 shrink-0 w-7">
                        {ev.minute}'
                      </span>
                      <div>
                        <span
                          className={`font-semibold mr-1.5 ${
                            ev.type === 'goal'
                              ? 'text-emerald-400'
                              : ev.type === 'yellow'
                              ? 'text-amber-400'
                              : ev.type === 'red'
                              ? 'text-rose-400'
                              : ev.type === 'offside'
                              ? 'text-amber-300'
                              : ev.type === 'save'
                              ? 'text-sky-400'
                              : ev.type === 'post'
                              ? 'text-orange-400'
                              : 'text-slate-300'
                          }`}
                        >
                          {ev.type === 'goal'
                            ? 'GOL'
                            : ev.type === 'yellow'
                            ? 'AMARILLA'
                            : ev.type === 'red'
                            ? 'ROJA'
                            : ev.type === 'offside'
                            ? 'F. JUEGO'
                            : ev.type === 'save'
                            ? 'PARADA'
                            : ev.type === 'post'
                            ? 'PALO'
                            : 'CAMBIO'}
                        </span>
                        <span className="text-slate-200">{ev.description}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated Substitutions Window Modal */}
      <MatchSubsModal
        isOpen={subsModalOpen}
        club={userClubObj}
        simPlayers={userSimPlayers}
        tactics={userTactics}
        allPlayers={allPlayers}
        subsUsed={userSubsUsed}
        minute={sim.minute}
        subEvents={sim.events.filter((ev) => ev.type === 'sub' && ev.teamSide === userSide)}
        onSubstitute={handleModalSub}
        onUpdateTactics={updateLiveTactics}
        onCloseAndResume={handleCloseSubsModal}
      />
    </div>
  );
};
