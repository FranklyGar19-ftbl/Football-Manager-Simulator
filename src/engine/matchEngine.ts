import { FORMATIONS, getPositionFitScore } from '../data/formations';
import {
  Club,
  MatchEvent,
  MatchStats,
  MatchTeamStats,
  Player,
  TacticsConfig,
} from '../types/football';

export const PITCH_W = 105;
export const PITCH_H = 68;
export const GOAL_Y_TOP = 30.34;
export const GOAL_Y_BOT = 37.66;

export interface SimPlayer {
  id: string;
  clubId: string;
  side: 'home' | 'away';
  slotIndex: number;
  shortName: string;
  shirtNumber: number;
  isGK: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  stamina: number;
  yellowCard: boolean;
  redCard: boolean;
  rating: number;
  pickupCooldown: number;
  holdTime: number;
  player: Player;
  fitScore: number;
}

export interface SimBall {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  carrierId: string | null;
  lastTouchSide: 'home' | 'away' | null;
  lastTouchPlayerId: string | null;
  lastPasserId: string | null;
  intendedReceiverId: string | null;
  isShot: boolean;
  offsidePending: {
    targetId: string;
    offsideIds?: string[];
    offsideX: number;
    side: 'home' | 'away';
  } | null;
  trail: { x: number; y: number }[];
}

export interface PendingSetPiece {
  type: 'corner' | 'throw' | 'goalkick' | 'freekick' | 'penalty';
  side: 'home' | 'away';
  takerId: string;
  x: number;
  y: number;
  timer: number;
}

export interface VarReviewState {
  active: boolean;
  timer: number;
  incidentType: 'penalty' | 'red_card';
  decision: 'confirmed_penalty' | 'no_penalty' | 'confirmed_red' | 'yellow_only';
  side: 'home' | 'away';
  offenderId: string;
  offenderName: string;
  victimId?: string;
  victimName?: string;
  boxX: number;
  boxY: number;
  message: string;
}

export interface MatchSimState {
  minute: number; // 0 to 90+
  elapsedMatchSeconds: number; // 0 to 5400
  half: 1 | 2;
  phase: 'PRE_KICKOFF' | 'PLAYING' | 'GOAL_CELEBRATION' | 'HALFTIME' | 'FULLTIME';
  phaseTimer: number;
  homeGoals: number;
  awayGoals: number;
  homeTactics: TacticsConfig;
  awayTactics: TacticsConfig;
  homePlayers: SimPlayer[];
  awayPlayers: SimPlayer[];
  ball: SimBall;
  pendingSetPiece: PendingSetPiece | null;
  possessionFramesHome: number;
  possessionFramesAway: number;
  homeStats: MatchTeamStats;
  awayStats: MatchTeamStats;
  events: MatchEvent[];
  decisionCooldown: number;
  tackleCooldown: number;
  homeSubsUsed: number;
  awaySubsUsed: number;
  kickoffSide: 'home' | 'away';
  lastGoalBanner: { scorer: string; team: string; side: 'home' | 'away'; minute: number } | null;
  offsideBanner: {
    playerName: string;
    teamName: string;
    side: 'home' | 'away';
    minute: number;
    lineX: number;
    timer: number;
  } | null;
  varReview: VarReviewState | null;
  difficulty?: 'facil' | 'normal' | 'dificil' | 'leyenda';
}

function getSlotPitchAnchor(
  slotIdx: number,
  tactics: TacticsConfig,
  side: 'home' | 'away',
  ballX: number,
  hasPossession: boolean,
  half: 1 | 2 = 1
): { x: number; y: number } {
  const slots = FORMATIONS[tactics.formation].slots;
  const slot = slots[slotIdx] ?? slots[0];
  const isGK = slotIdx === 0;

  // Real-life halftime side switch:
  // In Half 1: home attacks right (+X, toward PITCH_W), defends left (0). away attacks left (-X, toward 0), defends right (PITCH_W).
  // In Half 2: home attacks left (-X, toward 0), defends right (PITCH_W). away attacks right (+X, toward PITCH_W), defends left (0).
  const attDir: 1 | -1 = side === 'home' ? (half === 1 ? 1 : -1) : (half === 1 ? -1 : 1);

  if (isGK) {
    const gkX = attDir === 1 ? 4.2 : PITCH_W - 4.2;
    return { x: gkX, y: PITCH_H / 2 };
  }

  const widthScale = tactics.width === 'estrecha' ? 0.8 : tactics.width === 'ancha' ? 1.16 : 1.0;
  const rawYNorm = 50 + (slot.x - 50) * widthScale;
  const clampedYNorm = Math.max(7, Math.min(93, rawYNorm));

  const lineShift = tactics.lineHeight === 'baja' ? -6 : tactics.lineHeight === 'alta' ? 6 : 0;
  const mentalityShift =
    tactics.mentality === 'ultradefensiva' ? -8 :
    tactics.mentality === 'defensiva' ? -4 :
    tactics.mentality === 'ofensiva' ? 5 :
    tactics.mentality === 'ultraofensiva' ? 9 : 0;

  const ballFactor = attDir === 1 ? (ballX / PITCH_W - 0.5) * 32 : (0.5 - ballX / PITCH_W) * 32;
  const possessionShift = hasPossession ? 7 : -5;

  const playerId = tactics.lineup[slotIdx];
  const instr = tactics.instructions[playerId] ?? 'equilibrado';
  const instrShift =
    instr === 'subir_ataque' ? 8 :
    instr === 'quedarse_atras' ? -7 :
    instr === 'libertad' ? 4 : 0;

  if (attDir === 1) {
    const baseX = (slot.y / 100) * PITCH_W + lineShift + mentalityShift + ballFactor + possessionShift + instrShift;
    return {
      x: Math.max(9, Math.min(PITCH_W - 7, baseX)),
      y: (clampedYNorm / 100) * PITCH_H,
    };
  } else {
    const baseX = ((100 - slot.y) / 100) * PITCH_W - lineShift - mentalityShift - ballFactor - possessionShift - instrShift;
    return {
      x: Math.max(7, Math.min(PITCH_W - 9, baseX)),
      y: ((100 - clampedYNorm) / 100) * PITCH_H,
    };
  }
}

function createSimPlayers(club: Club, allPlayers: Record<string, Player>, side: 'home' | 'away'): SimPlayer[] {
  const slots = FORMATIONS[club.tactics.formation].slots;
  return club.tactics.lineup.map((pid, idx) => {
    const p = allPlayers[pid] ?? Object.values(allPlayers).find((pl) => pl.clubId === club.id)!;
    const slot = slots[idx] ?? slots[0];
    const anchor = getSlotPitchAnchor(idx, club.tactics, side, PITCH_W / 2, side === 'home', 1);
    const startX =
      idx === 0
        ? anchor.x
        : side === 'home'
        ? Math.min(PITCH_W / 2 - 2.5, anchor.x * 0.85)
        : Math.max(PITCH_W / 2 + 2.5, PITCH_W - (PITCH_W - anchor.x) * 0.85);
    return {
      id: p.id,
      clubId: club.id,
      side,
      slotIndex: idx,
      shortName: p.shortName,
      shirtNumber: p.shirtNumber,
      isGK: idx === 0,
      x: startX,
      y: anchor.y,
      vx: 0,
      vy: 0,
      targetX: startX,
      targetY: anchor.y,
      stamina: p.stamina,
      yellowCard: false,
      redCard: false,
      rating: 6.5,
      pickupCooldown: 0,
      holdTime: 0,
      player: p,
      fitScore: getPositionFitScore(p.position, p.secondaryPositions, slot),
    };
  });
}

export function createInitialMatchSim(
  homeClub: Club,
  awayClub: Club,
  allPlayers: Record<string, Player>,
  difficulty: 'facil' | 'normal' | 'dificil' | 'leyenda' = 'normal'
): MatchSimState {
  const homeTactics: TacticsConfig = JSON.parse(JSON.stringify(homeClub.tactics));
  const awayTactics: TacticsConfig = JSON.parse(JSON.stringify(awayClub.tactics));

  return {
    minute: 0,
    elapsedMatchSeconds: 0,
    half: 1,
    phase: 'PRE_KICKOFF',
    phaseTimer: 0.7,
    homeGoals: 0,
    awayGoals: 0,
    homeTactics,
    awayTactics,
    homePlayers: createSimPlayers(homeClub, allPlayers, 'home'),
    awayPlayers: createSimPlayers(awayClub, allPlayers, 'away'),
    ball: {
      x: PITCH_W / 2,
      y: PITCH_H / 2,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      carrierId: null,
      lastTouchSide: 'home',
      lastTouchPlayerId: null,
      lastPasserId: null,
      intendedReceiverId: null,
      isShot: false,
      offsidePending: null,
      trail: [],
    },
    pendingSetPiece: null,
    possessionFramesHome: 1,
    possessionFramesAway: 1,
    homeStats: {
      possession: 50,
      shots: 0,
      shotsOnTarget: 0,
      xg: 0,
      passesCompleted: 0,
      passesAttempted: 0,
      corners: 0,
      tackles: 0,
      fouls: 0,
      offsides: 0,
    },
    awayStats: {
      possession: 50,
      shots: 0,
      shotsOnTarget: 0,
      xg: 0,
      passesCompleted: 0,
      passesAttempted: 0,
      corners: 0,
      tackles: 0,
      fouls: 0,
      offsides: 0,
    },
    events: [],
    decisionCooldown: 0.35,
    tackleCooldown: 0,
    homeSubsUsed: 0,
    awaySubsUsed: 0,
    kickoffSide: 'home',
    lastGoalBanner: null,
    offsideBanner: null,
    varReview: null,
    difficulty,
  };
}

function resetPositionsForKickoff(state: MatchSimState, kickoffSide: 'home' | 'away') {
  state.ball.x = PITCH_W / 2;
  state.ball.y = PITCH_H / 2;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.isShot = false;
  state.ball.offsidePending = null;
  state.ball.trail = [];
  state.ball.lastPasserId = null;
  state.ball.intendedReceiverId = null;
  state.pendingSetPiece = null;
  state.offsideBanner = null;

  const resetTeam = (players: SimPlayer[], tactics: TacticsConfig, side: 'home' | 'away') => {
    const attDir: 1 | -1 = side === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
    players.forEach((sp, idx) => {
      if (sp.redCard) return;
      sp.pickupCooldown = 0;
      sp.holdTime = 0;
      const anchor = getSlotPitchAnchor(idx, tactics, side, PITCH_W / 2, side === kickoffSide, state.half);
      sp.x =
        idx === 0
          ? anchor.x
          : attDir === 1
          ? Math.min(PITCH_W / 2 - 3, anchor.x * 0.85)
          : Math.max(PITCH_W / 2 + 3, PITCH_W - (PITCH_W - anchor.x) * 0.85);
      sp.y = anchor.y;
      sp.vx = 0;
      sp.vy = 0;
    });
  };

  resetTeam(state.homePlayers, state.homeTactics, 'home');
  resetTeam(state.awayPlayers, state.awayTactics, 'away');

  const kickoffTeam = kickoffSide === 'home' ? state.homePlayers : state.awayPlayers;
  const active = kickoffTeam.filter((p) => !p.redCard);
  const striker = active[active.length - 1] ?? active[1];
  if (striker) {
    const kickAttDir: 1 | -1 = kickoffSide === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
    striker.x = PITCH_W / 2 - kickAttDir * 0.6;
    striker.y = PITCH_H / 2;
    state.ball.carrierId = striker.id;
    state.ball.lastTouchSide = kickoffSide;
    state.ball.lastTouchPlayerId = striker.id;
  }
}

function executePass(
  state: MatchSimState,
  passer: SimPlayer,
  target: SimPlayer,
  callbacks?: StepCallbacks,
  lofted = false,
  checkOffside = true
) {
  const leadX = Math.max(4, Math.min(PITCH_W - 4, target.x + target.vx * 0.22));
  const leadY = Math.max(4, Math.min(PITCH_H - 4, target.y + target.vy * 0.22));
  const dx = leadX - state.ball.x;
  const dy = leadY - state.ball.y;
  const dist = Math.max(0.8, Math.hypot(dx, dy));
  const passSpeed = Math.min(22, 13 + dist * 0.32);
  const accuracyError = (1 - (passer.player.attributes.pase / 100) * 0.9) * 1.45;

  // Evaluate official FIFA Law 11 offside position at moment of pass release
  let pendingOffside: SimBall['offsidePending'] = null;
  if (checkOffside && !passer.isGK && !target.isGK) {
    const teammates = (passer.side === 'home' ? state.homePlayers : state.awayPlayers).filter(
      (t) => !t.redCard && !t.isGK && t.id !== passer.id
    );
    const opps = (passer.side === 'home' ? state.awayPlayers : state.homePlayers).filter((o) => !o.redCard);
    const passerAttDir: 1 | -1 = passer.side === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);

    if (passerAttDir === 1) {
      const sorted = [...opps].sort((a, b) => b.x - a.x);
      const secondLastX = sorted[1]?.x ?? sorted[0]?.x ?? PITCH_W - 10;
      const offsideIds = teammates
        .filter((tm) => {
          const inOppHalf = tm.x > PITCH_W / 2 + 0.5;
          const aheadOfBall = tm.x > state.ball.x + 0.35;
          const pastSecondLast = tm.x > secondLastX + 0.35;
          return inOppHalf && aheadOfBall && pastSecondLast;
        })
        .map((tm) => tm.id);

      if (offsideIds.length > 0) {
        pendingOffside = {
          targetId: target.id,
          offsideIds,
          offsideX: Math.max(PITCH_W / 2, secondLastX),
          side: passer.side,
        };
      }
    } else {
      const sorted = [...opps].sort((a, b) => a.x - b.x);
      const secondLastX = sorted[1]?.x ?? sorted[0]?.x ?? 10;
      const offsideIds = teammates
        .filter((tm) => {
          const inOppHalf = tm.x < PITCH_W / 2 - 0.5;
          const aheadOfBall = tm.x < state.ball.x - 0.35;
          const pastSecondLast = tm.x < secondLastX - 0.35;
          return inOppHalf && aheadOfBall && pastSecondLast;
        })
        .map((tm) => tm.id);

      if (offsideIds.length > 0) {
        pendingOffside = {
          targetId: target.id,
          offsideIds,
          offsideX: Math.min(PITCH_W / 2, secondLastX),
          side: passer.side,
        };
      }
    }
  }

  state.ball.carrierId = null;
  state.ball.isShot = false;
  state.ball.offsidePending = pendingOffside;
  state.ball.lastPasserId = passer.id;
  state.ball.intendedReceiverId = target.id;
  state.ball.lastTouchSide = passer.side;
  state.ball.lastTouchPlayerId = passer.id;
  state.ball.vx = (dx / dist) * passSpeed + (Math.random() - 0.5) * accuracyError;
  state.ball.vy = (dy / dist) * passSpeed + (Math.random() - 0.5) * accuracyError;
  state.ball.vz = lofted || dist > 28 ? 3.8 : 0;

  passer.pickupCooldown = 0.42;
  passer.holdTime = 0;

  const teamStats = passer.side === 'home' ? state.homeStats : state.awayStats;
  teamStats.passesAttempted++;
  callbacks?.onKick?.(0.5);
}

export interface StepCallbacks {
  onWhistle?: (double?: boolean) => void;
  onKick?: (power?: number) => void;
  onGoal?: (scoringSide: 'home' | 'away') => void;
  onRedCard?: (side: 'home' | 'away') => void;
  onOffside?: (side: 'home' | 'away') => void;
  onVarReview?: (review: VarReviewState) => void;
  onPenaltyAwarded?: (side: 'home' | 'away') => void;
}

export function stepMatchSimulation(
  state: MatchSimState,
  dt: number,
  homeClubName: string,
  awayClubName: string,
  callbacks?: StepCallbacks
) {
  if (state.phase === 'FULLTIME' || state.phase === 'HALFTIME') return;

  if (state.varReview) {
    state.varReview.timer -= dt;
    if (state.varReview.timer <= 0) {
      const vr = state.varReview;
      state.varReview = null;
      const minNow = Math.max(1, state.minute);

      if (vr.incidentType === 'penalty' && vr.decision === 'confirmed_penalty') {
        const attSide = vr.side;
        const attTactics = attSide === 'home' ? state.homeTactics : state.awayTactics;
        const attPlayers = attSide === 'home' ? state.homePlayers : state.awayPlayers;
        const taker =
          (attTactics.penaltyTakerId && attPlayers.find((p) => p.id === attTactics.penaltyTakerId && !p.redCard)) ||
          attPlayers.find((p) => !p.isGK && !p.redCard && p.id === vr.victimId) ||
          attPlayers.find((p) => !p.isGK && !p.redCard) ||
          attPlayers[9];

        const attDir: 1 | -1 = attSide === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
        const spotX = attDir === 1 ? PITCH_W - 11 : 11;
        const spotY = PITCH_H / 2;

        state.events.unshift({
          minute: minNow,
          type: 'var',
          teamSide: attSide,
          playerId: vr.offenderId,
          playerName: vr.offenderName,
          description: `📺 ¡DECISIÓN TRAS VAR: PENALTI CONFIRMADO! Falta imprudente de ${vr.offenderName} sobre ${vr.victimName ?? 'delantero'}.`,
        });

        if (taker) {
          state.pendingSetPiece = {
            type: 'penalty',
            side: attSide,
            takerId: taker.id,
            x: spotX,
            y: spotY,
            timer: 2.2,
          };
          state.ball.x = spotX;
          state.ball.y = spotY;
          state.ball.vx = 0;
          state.ball.vy = 0;
          state.ball.z = 0;
          state.ball.carrierId = null;
          state.ball.lastTouchSide = attSide;
          state.ball.lastTouchPlayerId = taker.id;
        }

        callbacks?.onPenaltyAwarded?.(attSide);
      } else if (vr.incidentType === 'red_card' && vr.decision === 'confirmed_red') {
        const pool = vr.side === 'home' ? state.homePlayers : state.awayPlayers;
        const offender = pool.find((p) => p.id === vr.offenderId);
        if (offender && !offender.redCard) {
          offender.redCard = true;
          offender.rating = Math.max(3.0, Math.round((offender.rating - 1.8) * 10) / 10);
          state.events.unshift({
            minute: minNow,
            type: 'var',
            teamSide: offender.side,
            playerId: offender.id,
            playerName: offender.shortName,
            description: `📺 ¡DECISIÓN TRAS VAR: TARJETA ROJA DIRECTA para ${offender.shortName}! Entrada temeraria confirmada en el monitor.`,
          });
          callbacks?.onRedCard?.(offender.side);
        }
      }
    }
    return;
  }

  const MATCH_SECONDS_PER_REAL_SEC = 60;

  if (state.phase === 'PRE_KICKOFF') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      resetPositionsForKickoff(state, state.kickoffSide);
      state.phase = 'PLAYING';
      callbacks?.onWhistle?.(false);
    }
    return;
  }

  if (state.phase === 'GOAL_CELEBRATION') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      state.lastGoalBanner = null;
      resetPositionsForKickoff(state, state.kickoffSide);
      state.phase = 'PLAYING';
      callbacks?.onWhistle?.(false);
    }
    return;
  }

  state.elapsedMatchSeconds += dt * MATCH_SECONDS_PER_REAL_SEC;
  state.minute = Math.min(90, Math.floor(state.elapsedMatchSeconds / 60));

  if (state.half === 1 && state.elapsedMatchSeconds >= 2700) {
    state.half = 2;
    state.minute = 45;
    state.phase = 'HALFTIME';
    state.kickoffSide = 'away';
    state.pendingSetPiece = null;
    resetPositionsForKickoff(state, 'away');
    callbacks?.onWhistle?.(false);
    return;
  }

  if (state.half === 2 && state.elapsedMatchSeconds >= 5400) {
    state.minute = 90;
    state.phase = 'FULLTIME';
    state.pendingSetPiece = null;
    callbacks?.onWhistle?.(true);
    return;
  }

  const allPlayers = [...state.homePlayers, ...state.awayPlayers].filter((p) => !p.redCard);
  allPlayers.forEach((p) => {
    if (p.pickupCooldown > 0) p.pickupCooldown = Math.max(0, p.pickupCooldown - dt);
  });

  const ball = state.ball;
  state.decisionCooldown = Math.max(0, state.decisionCooldown - dt);
  state.tackleCooldown = Math.max(0, state.tackleCooldown - dt);

  if (state.offsideBanner) {
    state.offsideBanner.timer -= dt;
    if (state.offsideBanner.timer <= 0) {
      state.offsideBanner = null;
    }
  }

  // Execute crisp set-piece kick/throw after brief setup & authentic player spacing
  if (state.pendingSetPiece) {
    const sp = state.pendingSetPiece;
    sp.timer -= dt;
    const taker = allPlayers.find((p) => p.id === sp.takerId);
    if (taker) {
      taker.x = sp.x;
      taker.y = sp.y;
      taker.vx = 0;
      taker.vy = 0;
      ball.x = sp.x;
      ball.y = sp.y;
      ball.vx = 0;
      ball.vy = 0;
      ball.z = 0;
      ball.lastTouchSide = sp.side;
      ball.lastTouchPlayerId = taker.id;
    }

    // During offside indirect free kick or goal kick setup, offending/pressing players retreat cleanly
    // while the team awarded the ball pushes upfield to receive the restart
    if (sp.type === 'freekick' || sp.type === 'goalkick') {
      const moveTowards = (p: SimPlayer, tx: number, ty: number, moveSpeed: number) => {
        const dx = tx - p.x;
        const dy = ty - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.2) {
          const step = Math.min(dist, moveSpeed * dt);
          p.x = Math.max(2, Math.min(PITCH_W - 2, p.x + (dx / dist) * step));
          p.y = Math.max(2, Math.min(PITCH_H - 2, p.y + (dy / dist) * step));
        }
        p.vx = 0;
        p.vy = 0;
      };

      const kickTeam = sp.side === 'home' ? state.homePlayers : state.awayPlayers;
      const kickTactics = sp.side === 'home' ? state.homeTactics : state.awayTactics;
      const oppTeam = sp.side === 'home' ? state.awayPlayers : state.homePlayers;
      const oppTactics = sp.side === 'home' ? state.awayTactics : state.homeTactics;

      const spAttDir: 1 | -1 = sp.side === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
      const buildupRefX =
        spAttDir === 1 ? Math.min(PITCH_W - 18, sp.x + 22) : Math.max(18, sp.x - 22);

      kickTeam.forEach((p, idx) => {
        if (p.redCard || p.id === sp.takerId) return;
        const anchor = getSlotPitchAnchor(idx, kickTactics, sp.side, buildupRefX, true, state.half);
        if (p.isGK) {
          moveTowards(p, anchor.x, anchor.y, 8);
          return;
        }
        // Keep field teammates ahead or cleanly spaced out of the immediate box to receive the free kick
        const minUpfieldX = spAttDir === 1 ? Math.max(anchor.x, sp.x + 8) : Math.min(anchor.x, sp.x - 8);
        const desiredX = Math.max(6, Math.min(PITCH_W - 6, minUpfieldX));
        moveTowards(p, desiredX, anchor.y, 12);
      });

      oppTeam.forEach((p, idx) => {
        if (p.redCard) return;
        const anchor = getSlotPitchAnchor(idx, oppTactics, sp.side === 'home' ? 'away' : 'home', buildupRefX, false, state.half);
        if (p.isGK) {
          moveTowards(p, anchor.x, anchor.y, 8);
          return;
        }
        // Offending team MUST retreat back at least 12m away from the free-kick spot toward their own half
        const safeLineX = spAttDir === 1 ? Math.max(anchor.x, sp.x + 13) : Math.min(anchor.x, sp.x - 13);
        let desiredX = Math.max(8, Math.min(PITCH_W - 8, safeLineX));
        let desiredY = anchor.y;
        const dBall = Math.hypot(desiredX - sp.x, desiredY - sp.y);
        if (dBall < 11.5) {
          desiredX = spAttDir === 1 ? Math.min(PITCH_W - 6, sp.x + 12.5) : Math.max(6, sp.x - 12.5);
        }
        moveTowards(p, desiredX, desiredY, 15);
      });
    }

    if (sp.type === 'penalty') {
      const moveTowards = (p: SimPlayer, tx: number, ty: number, moveSpeed: number) => {
        const dx = tx - p.x;
        const dy = ty - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.2) {
          const step = Math.min(dist, moveSpeed * dt);
          p.x = Math.max(2, Math.min(PITCH_W - 2, p.x + (dx / dist) * step));
          p.y = Math.max(2, Math.min(PITCH_H - 2, p.y + (dy / dist) * step));
        }
        p.vx = 0;
        p.vy = 0;
      };

      const spAttDir: 1 | -1 = sp.side === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
      const defTeam = sp.side === 'home' ? state.awayPlayers : state.homePlayers;
      const defGK = defTeam[0];
      if (defGK) {
        const gkGoalX = spAttDir === 1 ? PITCH_W - 3.4 : 3.4;
        moveTowards(defGK, gkGoalX, PITCH_H / 2, 10);
      }

      if (taker) {
        taker.x = sp.x - spAttDir * 1.8;
        taker.y = sp.y;
        taker.vx = 0;
        taker.vy = 0;
      }

      const safeLineX = spAttDir === 1 ? PITCH_W - 20 : 20;
      [...state.homePlayers, ...state.awayPlayers].forEach((p, idx) => {
        if (p.id === sp.takerId || p.isGK || p.redCard) return;
        const targetX = spAttDir === 1 ? Math.min(safeLineX, p.x) : Math.max(safeLineX, p.x);
        const targetY = 14 + (idx % 8) * 5.2;
        moveTowards(p, targetX, targetY, 12);
      });
    }

    if (sp.timer <= 0) {
      state.pendingSetPiece = null;
      if (taker) {
        const team = taker.side === 'home' ? state.homePlayers : state.awayPlayers;
        const opps = (taker.side === 'home' ? state.awayPlayers : state.homePlayers).filter((o) => !o.redCard);
        const candidates = team.filter((t) => !t.redCard && t.id !== taker.id && !t.isGK);
        const takerAttDir: 1 | -1 = taker.side === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
        if (sp.type === 'penalty') {
          const defTeam = taker.side === 'home' ? state.awayPlayers : state.homePlayers;
          const defGK = defTeam[0];
          const targetGoalX = takerAttDir === 1 ? PITCH_W : 0;
          const cornerSign = Math.random() < 0.5 ? -1 : 1;
          const aimY = PITCH_H / 2 + cornerSign * (2.8 + Math.random() * 0.7);
          const dx = targetGoalX - sp.x;
          const dy = aimY - sp.y;
          const dist = Math.hypot(dx, dy);
          const shotSpeed = 30 + (taker.player.attributes.tiro / 100) * 8;

          const takerSkill = taker.player.attributes.tiro;
          const gkSkill = defGK ? defGK.player.attributes.tiro : 75;
          const saveProb = Math.max(0.12, Math.min(0.38, 0.22 + (gkSkill - takerSkill) * 0.005));
          const willSave = Math.random() < saveProb;

          const attStats = taker.side === 'home' ? state.homeStats : state.awayStats;
          attStats.shots++;
          attStats.shotsOnTarget++;
          attStats.xg = Math.round((attStats.xg + 0.78) * 100) / 100;

          ball.carrierId = null;
          ball.intendedReceiverId = null;
          ball.offsidePending = null;
          ball.isShot = true;
          ball.lastTouchSide = taker.side;
          ball.lastTouchPlayerId = taker.id;

          if (willSave && defGK) {
            ball.vx = (dx / dist) * (shotSpeed * 0.35);
            ball.vy = (dy / dist) * (shotSpeed * 0.35);
            ball.vz = 0.8;
            defGK.rating = Math.min(9.9, Math.round((defGK.rating + 0.7) * 10) / 10);
            state.events.unshift({
              minute: Math.max(1, state.minute),
              type: 'save',
              teamSide: defGK.side,
              playerId: defGK.id,
              playerName: defGK.shortName,
              description: `¡PENALTI PARADO! ¡${defGK.shortName} detiene el lanzamiento de ${taker.shortName}!`,
            });
          } else {
            ball.vx = (dx / dist) * shotSpeed;
            ball.vy = (dy / dist) * shotSpeed;
            ball.vz = 1.2;
            state.events.unshift({
              minute: Math.max(1, state.minute),
              type: 'penalty',
              teamSide: taker.side,
              playerId: taker.id,
              playerName: taker.shortName,
              description: `¡PENALTI ejecutado con maestría por ${taker.shortName}!`,
            });
          }
          callbacks?.onKick?.(1.0);
        } else if (sp.type === 'corner') {
          // Cross into the penalty spot area
          const boxX = takerAttDir === 1 ? PITCH_W - 12 : 12;
          const target =
            candidates.sort(
              (a, b) =>
                Math.hypot(a.x - boxX, a.y - PITCH_H / 2) -
                Math.hypot(b.x - boxX, b.y - PITCH_H / 2)
            )[0] ?? candidates[0];
          if (target) executePass(state, taker, target, callbacks, true, false);
        } else if (sp.type === 'freekick' || sp.type === 'goalkick') {
          // Clear upfield pass to an open, onside teammate in space
          const sortedOpps = [...opps].sort((a, b) =>
            takerAttDir === 1 ? b.x - a.x : a.x - b.x
          );
          const secondLastX = sortedOpps[1]?.x ?? sortedOpps[0]?.x ?? (takerAttDir === 1 ? PITCH_W - 10 : 10);

          const target =
            candidates
              .filter((t) => t.x > 6 && t.x < PITCH_W - 6 && t.y > 6 && t.y < PITCH_H - 6)
              .sort((a, b) => {
                const scoreCandidate = (t: SimPlayer) => {
                  const forwardGain = takerAttDir === 1 ? t.x - taker.x : taker.x - t.x;
                  const dist = Math.hypot(t.x - taker.x, t.y - taker.y);
                  const minOppDist = opps.length
                    ? Math.min(...opps.map((o) => Math.hypot(o.x - t.x, o.y - t.y)))
                    : 15;
                  const isOffsidePos =
                    takerAttDir === 1
                      ? t.x > PITCH_W / 2 && t.x > secondLastX - 0.5
                      : t.x < PITCH_W / 2 && t.x < secondLastX + 0.5;
                  const idealDistScore = dist >= 11 && dist <= 42 ? 12 : dist < 11 ? -15 : -4;
                  return (
                    forwardGain * 1.15 +
                    Math.min(18, minOppDist) * 1.6 +
                    idealDistScore +
                    (isOffsidePos ? -90 : 0)
                  );
                };
                return scoreCandidate(b) - scoreCandidate(a);
              })[0] ?? candidates[0];

          if (target) {
            const passDist = Math.hypot(target.x - taker.x, target.y - taker.y);
            executePass(
              state,
              taker,
              target,
              callbacks,
              sp.type === 'goalkick' || passDist > 26,
              sp.type === 'freekick'
            );
          }
        } else {
          // Throw-in: find an open teammate nearby
          const target =
            candidates
              .filter((t) => t.x > 6 && t.x < PITCH_W - 6 && t.y > 6 && t.y < PITCH_H - 6)
              .sort((a, b) => {
                const scoreThrow = (t: SimPlayer) => {
                  const dist = Math.hypot(t.x - taker.x, t.y - taker.y);
                  const minOppDist = opps.length
                    ? Math.min(...opps.map((o) => Math.hypot(o.x - t.x, o.y - t.y)))
                    : 10;
                  return Math.min(10, minOppDist) * 1.8 - Math.abs(dist - 14) * 0.45;
                };
                return scoreThrow(b) - scoreThrow(a);
              })[0] ?? candidates[0];
          if (target) executePass(state, taker, target, callbacks, false, false);
        }
        state.decisionCooldown = 0.25;
      }
    }
    return;
  }

  const carrier = ball.carrierId ? allPlayers.find((p) => p.id === ball.carrierId) ?? null : null;

  if (carrier) {
    if (carrier.side === 'home') state.possessionFramesHome++;
    else state.possessionFramesAway++;
    carrier.holdTime += dt;
  } else if (ball.lastTouchSide === 'home') {
    state.possessionFramesHome++;
  } else if (ball.lastTouchSide === 'away') {
    state.possessionFramesAway++;
  }

  const totalPoss = Math.max(1, state.possessionFramesHome + state.possessionFramesAway);
  state.homeStats.possession = Math.round((state.possessionFramesHome / totalPoss) * 100);
  state.awayStats.possession = 100 - state.homeStats.possession;

  const getPressers = (team: SimPlayer[], tactics: TacticsConfig): Set<string> => {
    const pressCount = tactics.pressing === 'extrema' ? 3 : tactics.pressing === 'alta' ? 2 : 2;
    const sorted = [...team]
      .filter((p) => !p.redCard && !p.isGK)
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    return new Set(sorted.slice(0, pressCount).map((p) => p.id));
  };

  const homeHasPoss = carrier ? carrier.side === 'home' : ball.lastTouchSide === 'home';
  const homePressers = !homeHasPoss ? getPressers(state.homePlayers, state.homeTactics) : new Set<string>();
  const awayPressers = homeHasPoss ? getPressers(state.awayPlayers, state.awayTactics) : new Set<string>();

  const updateTeamMovement = (
    team: SimPlayer[],
    opponents: SimPlayer[],
    tactics: TacticsConfig,
    side: 'home' | 'away',
    hasPoss: boolean,
    pressers: Set<string>
  ) => {
    const pressEngageSpeed =
      tactics.pressing === 'extrema' ? 1.05 : tactics.pressing === 'alta' ? 1.03 : 1.0;
    const attDir: 1 | -1 = side === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);

    team.forEach((sp, idx) => {
      if (sp.redCard) return;

      const pressDrain = pressers.has(sp.id) ? 0.42 : 0.22;
      const staminaRecover = sp.player.attributes.fisico / 100;
      sp.stamina = Math.max(32, sp.stamina - dt * pressDrain * (1.25 - staminaRecover * 0.45));

      const isIntendedReceiver = !carrier && ball.intendedReceiverId === sp.id;

      if (sp.isGK) {
        const ballNearBox = attDir === 1 ? ball.x < 24 : ball.x > PITCH_W - 24;
        const goalX = attDir === 1 ? (ballNearBox ? 5.0 : 3.6) : (ballNearBox ? PITCH_W - 5.0 : PITCH_W - 3.6);
        const desiredY = Math.max(GOAL_Y_TOP - 0.6, Math.min(GOAL_Y_BOT + 0.6, ball.y));
        sp.targetX = goalX;
        sp.targetY = desiredY;
      } else if (carrier && carrier.id === sp.id) {
        const goalX = attDir === 1 ? PITCH_W - 10 : 10;
        let avoidY = 0;
        let avoidX = 0;
        for (const opp of opponents) {
          if (opp.redCard) continue;
          const d = Math.hypot(opp.x - sp.x, opp.y - sp.y);
          if (d < 8 && d > 0.1) {
            avoidY += ((sp.y - opp.y) / d) * 4.5;
            avoidX += ((sp.x - opp.x) / d) * 1.8;
          }
        }
        sp.targetX = Math.max(5, Math.min(PITCH_W - 5, goalX + avoidX));
        sp.targetY = Math.max(8, Math.min(PITCH_H - 8, sp.y + (PITCH_H / 2 - sp.y) * 0.2 + avoidY));
      } else if (isIntendedReceiver) {
        // Intended pass receiver meets the incoming ball
        sp.targetX = Math.max(3, Math.min(PITCH_W - 3, ball.x + ball.vx * 0.16));
        sp.targetY = Math.max(3, Math.min(PITCH_H - 3, ball.y + ball.vy * 0.16));
      } else if (!carrier && (pressers.has(sp.id) || (hasPoss && Math.hypot(sp.x - ball.x, sp.y - ball.y) < 16))) {
        sp.targetX = Math.max(2, Math.min(PITCH_W - 2, ball.x));
        sp.targetY = Math.max(2, Math.min(PITCH_H - 2, ball.y));
      } else if (carrier && carrier.side !== side && pressers.has(sp.id)) {
        const pressRadius =
          tactics.pressing === 'conservadora' ? 36 :
          tactics.pressing === 'equilibrada' ? 45 :
          tactics.pressing === 'alta' ? 54 : 64;
        if (Math.hypot(carrier.x - sp.x, carrier.y - sp.y) < pressRadius) {
          sp.targetX = carrier.x;
          sp.targetY = carrier.y;
        } else {
          const anchor = getSlotPitchAnchor(idx, tactics, side, ball.x, hasPoss, state.half);
          sp.targetX = anchor.x;
          sp.targetY = anchor.y;
        }
      } else {
        const anchor = getSlotPitchAnchor(idx, tactics, side, ball.x, hasPoss, state.half);
        if (hasPoss) {
          if (idx >= 6) {
            const runBoost =
              tactics.style === 'contraataque'
                ? 11
                : tactics.style === 'bandas' && (idx === 8 || idx === 10)
                ? 9.5
                : idx >= 8
                ? 8
                : 5.5;
            anchor.x += attDir === 1 ? runBoost : -runBoost;
          }
          if (carrier && carrier.side === side && Math.hypot(sp.x - carrier.x, sp.y - carrier.y) < 24 && idx >= 4) {
            const laneY = sp.y < carrier.y ? Math.max(6, carrier.y - 11) : Math.min(PITCH_H - 6, carrier.y + 11);
            anchor.y = anchor.y * 0.55 + laneY * 0.45;
          }
        }
        sp.targetX = Math.max(4, Math.min(PITCH_W - 4, anchor.x));
        sp.targetY = Math.max(4, Math.min(PITCH_H - 4, anchor.y));
      }

      const dx = sp.targetX - sp.x;
      const dy = sp.targetY - sp.y;
      const dist = Math.hypot(dx, dy);

      const baseSpeed =
        (6.4 + (sp.player.attributes.ritmo / 100) * 3.8) *
        (0.8 + (sp.stamina / 100) * 0.2) *
        (pressers.has(sp.id) ? pressEngageSpeed : 1.0);
      const speed = carrier && carrier.id === sp.id ? baseSpeed * 0.91 : sp.isGK ? baseSpeed * 0.86 : baseSpeed;

      if (dist > 0.25) {
        const desiredVx = (dx / dist) * Math.min(speed, dist * 4.5);
        const desiredVy = (dy / dist) * Math.min(speed, dist * 4.5);
        sp.vx += (desiredVx - sp.vx) * Math.min(1, dt * 9.0);
        sp.vy += (desiredVy - sp.vy) * Math.min(1, dt * 9.0);
      } else {
        sp.vx *= 0.8;
        sp.vy *= 0.8;
      }

      sp.x = Math.max(2.0, Math.min(PITCH_W - 2.0, sp.x + sp.vx * dt));
      sp.y = Math.max(2.0, Math.min(PITCH_H - 2.0, sp.y + sp.vy * dt));
    });
  };

  updateTeamMovement(state.homePlayers, state.awayPlayers, state.homeTactics, 'home', homeHasPoss, homePressers);
  updateTeamMovement(state.awayPlayers, state.homePlayers, state.awayTactics, 'away', !homeHasPoss, awayPressers);

  // Soft player-to-player separation (tighter than tackle radius so tackles actually trigger!)
  for (let i = 0; i < allPlayers.length; i++) {
    const a = allPlayers[i];
    for (let j = i + 1; j < allPlayers.length; j++) {
      const b = allPlayers[j];
      if (a.isGK || b.isGK) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 1.35 && d > 0.01) {
        const push = (1.35 - d) * 0.4;
        const nx = dx / d;
        const ny = dy / d;
        a.x = Math.max(2, Math.min(PITCH_W - 2, a.x - nx * push));
        a.y = Math.max(2, Math.min(PITCH_H - 2, a.y - ny * push));
        b.x = Math.max(2, Math.min(PITCH_W - 2, b.x + nx * push));
        b.y = Math.max(2, Math.min(PITCH_H - 2, b.y + ny * push));
      }
    }
  }

  // Carrier actions (Dribble / Pass / Shoot / Tackle)
  if (carrier) {
    const carrierAttDir: 1 | -1 = carrier.side === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
    ball.x = Math.max(2, Math.min(PITCH_W - 2, carrier.x + carrierAttDir * 0.85));
    ball.y = carrier.y;
    ball.z = 0;
    ball.vx = carrier.vx;
    ball.vy = carrier.vy;
    ball.trail = [];
    ball.intendedReceiverId = null;

    const team = carrier.side === 'home' ? state.homePlayers : state.awayPlayers;
    const opps = carrier.side === 'home' ? state.awayPlayers : state.homePlayers;
    const tactics = carrier.side === 'home' ? state.homeTactics : state.awayTactics;
    const teamStats = carrier.side === 'home' ? state.homeStats : state.awayStats;
    const oppStats = carrier.side === 'home' ? state.awayStats : state.homeStats;

    const closestOpp = opps
      .filter((o) => !o.redCard && !o.isGK && o.pickupCooldown <= 0)
      .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y))[0];
    const closestOppDist = closestOpp ? Math.hypot(closestOpp.x - carrier.x, closestOpp.y - carrier.y) : 99;

    // Tackle contest (2.35m reach > 1.35m separation so real duels happen!)
    if (state.tackleCooldown <= 0 && !carrier.isGK && closestOpp && closestOppDist < 2.35) {
      state.tackleCooldown = 0.42;
      const defRoll = closestOpp.player.attributes.defensa * 0.65 + closestOpp.player.attributes.fisico * 0.35 + Math.random() * 26;
      const dribRoll = carrier.player.attributes.regate * 0.7 + carrier.player.attributes.ritmo * 0.3 + Math.random() * 26;

      if (defRoll > dribRoll + 2) {
        oppStats.tackles++;
        closestOpp.rating = Math.min(9.9, Math.round((closestOpp.rating + 0.15) * 10) / 10);
        carrier.pickupCooldown = 0.45;
        carrier.holdTime = 0;
        ball.carrierId = closestOpp.id;
        ball.lastTouchSide = closestOpp.side;
        ball.lastTouchPlayerId = closestOpp.id;
        ball.lastPasserId = null;
        ball.intendedReceiverId = null;
        state.decisionCooldown = 0.22;
        callbacks?.onKick?.(0.3);

        if (Math.random() < 0.12) {
          oppStats.fouls++;
          const inPenaltyBox =
            carrierAttDir === 1
              ? carrier.x >= PITCH_W - 16.5 && carrier.y >= (PITCH_H - 40.3) / 2 && carrier.y <= (PITCH_H + 40.3) / 2
              : carrier.x <= 16.5 && carrier.y >= (PITCH_H - 40.3) / 2 && carrier.y <= (PITCH_H + 40.3) / 2;

          if (inPenaltyBox && !closestOpp.isGK) {
            // Authentic penalty foul inside the box! Triggers VAR review
            state.varReview = {
              active: true,
              timer: 2.2,
              incidentType: 'penalty',
              decision: 'confirmed_penalty',
              side: carrier.side,
              offenderId: closestOpp.id,
              offenderName: closestOpp.shortName,
              victimId: carrier.id,
              victimName: carrier.shortName,
              boxX: carrier.x,
              boxY: carrier.y,
              message: `¡VAR EN ACCIÓN! El colegiado acude a la pantalla a revisar un derribo de ${closestOpp.shortName} sobre ${carrier.shortName} dentro del área.`,
            };
            if (!closestOpp.yellowCard && Math.random() < 0.45) {
              closestOpp.yellowCard = true;
            }
            callbacks?.onVarReview?.(state.varReview);
            return;
          }

          const cardRoll = Math.random();
          if (closestOpp.yellowCard && cardRoll < 0.32) {
            // Second yellow -> Red card
            closestOpp.redCard = true;
            closestOpp.rating = Math.max(3.5, Math.round((closestOpp.rating - 1.4) * 10) / 10);
            state.events.unshift({
              minute: Math.max(1, state.minute),
              type: 'red',
              teamSide: closestOpp.side,
              playerId: closestOpp.id,
              playerName: closestOpp.shortName,
              description: `¡Segunda amarilla y ROJA para ${closestOpp.shortName}! Expulsado del terreno de juego.`,
            });
            callbacks?.onRedCard?.(closestOpp.side);
          } else if (!closestOpp.yellowCard && cardRoll < 0.045) {
            // Direct straight red card on hard tackle reviewed with VAR
            state.varReview = {
              active: true,
              timer: 2.2,
              incidentType: 'red_card',
              decision: 'confirmed_red',
              side: closestOpp.side,
              offenderId: closestOpp.id,
              offenderName: closestOpp.shortName,
              victimId: carrier.id,
              victimName: carrier.shortName,
              boxX: closestOpp.x,
              boxY: closestOpp.y,
              message: `¡VAR EN ACCIÓN! El colegiado acude a la pantalla a revisar una entrada temeraria de ${closestOpp.shortName}.`,
            };
            callbacks?.onVarReview?.(state.varReview);
            return;
          } else if (!closestOpp.yellowCard && cardRoll < 0.25) {
            closestOpp.yellowCard = true;
            state.events.unshift({
              minute: Math.max(1, state.minute),
              type: 'yellow',
              teamSide: closestOpp.side,
              playerId: closestOpp.id,
              playerName: closestOpp.shortName,
              description: `Tarjeta amarilla para ${closestOpp.shortName} por entrada a destiempo.`,
            });
          }
        }
        return;
      } else {
        const awayY = carrier.y >= closestOpp.y ? 1.8 : -1.8;
        carrier.y = Math.max(4, Math.min(PITCH_H - 4, carrier.y + awayY));
      }
    }

    // Carrier decision (Shoot, Dribble, or Pass)
    const underHeavyPressure = closestOppDist < 4.5 && carrier.holdTime > 0.4;
    const heldTooLong = carrier.holdTime > 1.1;

    if (state.decisionCooldown <= 0 || underHeavyPressure || heldTooLong) {
      const targetGoalX = carrierAttDir === 1 ? PITCH_W : 0;
      const distToGoal = Math.hypot(targetGoalX - carrier.x, PITCH_H / 2 - carrier.y);
      const tempoFactor = tactics.tempo === 'rapido' ? 0.65 : tactics.tempo === 'lento' ? 1.15 : 0.9;

      const anglePenalty = Math.abs(carrier.y - PITCH_H / 2) / 34;
      const canShoot = !carrier.isGK && distToGoal < 30 && anglePenalty < 0.84;
      const shootUrgency = canShoot ? (31 - distToGoal) * 0.068 * (carrier.player.attributes.tiro / 78) : 0;

      if (canShoot && Math.random() < Math.min(0.88, shootUrgency)) {
        const aimY = PITCH_H / 2 + (Math.random() - 0.5) * 10.6;
        const dx = targetGoalX - carrier.x;
        const dy = aimY - carrier.y;
        const dist = Math.hypot(dx, dy);
        const shotSpeed = 28 + (carrier.player.attributes.tiro / 100) * 11;

        const xg = Math.max(0.03, Math.min(0.65, (1 - distToGoal / 32) * (1 - anglePenalty * 0.62) * 0.72));
        teamStats.shots++;
        teamStats.xg = Math.round((teamStats.xg + xg) * 100) / 100;

        carrier.pickupCooldown = 0.45;
        carrier.holdTime = 0;
        ball.carrierId = null;
        ball.intendedReceiverId = null;
        ball.offsidePending = null;
        ball.isShot = true;
        ball.vx = (dx / dist) * shotSpeed;
        ball.vy = (dy / dist) * shotSpeed;
        ball.vz = 2.0 + Math.random() * 1.6;
        state.decisionCooldown = 0.45;
        callbacks?.onKick?.(0.95);
      } else {
        const teammates = team.filter((t) => !t.redCard && t.id !== carrier.id && !t.isGK);
        let bestTarget: SimPlayer | null = null;
        let bestScore = -999;

        for (const tm of teammates) {
          const d = Math.hypot(tm.x - carrier.x, tm.y - carrier.y);
          if (d < 4 || d > 52) continue;
          const forwardGain = carrierAttDir === 1 ? tm.x - carrier.x : carrier.x - tm.x;
          const nearestOppDist = Math.min(
            ...opps.filter((o) => !o.redCard).map((o) => Math.hypot(o.x - tm.x, o.y - tm.y))
          );

          let styleScore = 0;
          if (tactics.style === 'posesion') styleScore = (d < 22 ? 12 : -2) + forwardGain * 0.55 + nearestOppDist * 1.3;
          else if (tactics.style === 'contraataque' || tactics.style === 'directo')
            styleScore = forwardGain * 1.45 + nearestOppDist;
          else if (tactics.style === 'bandas')
            styleScore = forwardGain * 0.9 + (Math.abs(tm.y - PITCH_H / 2) > 16 ? 12 : 0);
          else styleScore = forwardGain * 1.15 + nearestOppDist * 1.05;

          const score = styleScore + Math.random() * 10;
          if (score > bestScore) {
            bestScore = score;
            bestTarget = tm;
          }
        }

        // In the final third with space ahead, favor driving forward over pointless backward passes
        const targetForwardGain = bestTarget
          ? carrierAttDir === 1
            ? bestTarget.x - carrier.x
            : carrier.x - bestTarget.x
          : -10;
        const canDribbleForward = !carrier.isGK && distToGoal < 34 && closestOppDist > 4.2 && targetForwardGain < -2;

        const shouldPass =
          bestTarget &&
          !canDribbleForward &&
          (carrier.isGK || underHeavyPressure || heldTooLong || Math.random() < 0.8);

        if (shouldPass && bestTarget) {
          executePass(state, carrier, bestTarget, callbacks);
          state.decisionCooldown = (0.34 + Math.random() * 0.28) * tempoFactor;
        } else {
          state.decisionCooldown = 0.28 * tempoFactor;
        }
      }
    }
  } else {
    // Free ball physics
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 12) ball.trail.shift();

    const prevBallX = ball.x;
    const prevBallY = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.z > 0 || ball.vz > 0) {
      ball.z += ball.vz * dt;
      ball.vz -= 9.8 * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 0;
      }
    }

    const friction = ball.z > 0 ? 0.992 : 0.968;
    ball.vx *= Math.pow(friction, dt * 60);
    ball.vy *= Math.pow(friction, dt * 60);

    // Check Goal or Goal Line Out-of-bounds
    if (ball.x <= 0.6 || ball.x >= PITCH_W - 0.6) {
      const ballAtRight = ball.x >= PITCH_W - 0.6;
      // In half 1: home attacks right (x >= PITCH_W), away attacks left (x <= 0.6)
      // In half 2: home attacks left (x <= 0.6), away attacks right (x >= PITCH_W)
      const attackingSide: 'home' | 'away' =
        state.half === 1
          ? ballAtRight ? 'home' : 'away'
          : ballAtRight ? 'away' : 'home';
      const isGoalHeight = ball.y >= GOAL_Y_TOP && ball.y <= GOAL_Y_BOT;

      if (isGoalHeight) {
        const defendingGK = (attackingSide === 'home' ? state.awayPlayers : state.homePlayers)[0];
        const gkDist = defendingGK ? Math.hypot(defendingGK.x - ball.x, defendingGK.y - ball.y) : 99;
        const gkSaveChance = defendingGK ? Math.min(0.56, 0.14 + (defendingGK.player.attributes.tiro / 100) * 0.42) : 0.22;

        if (ball.isShot && gkDist < 6.0 && Math.random() < gkSaveChance) {
          const attStats = attackingSide === 'home' ? state.homeStats : state.awayStats;
          attStats.shotsOnTarget++;
          if (defendingGK) {
            defendingGK.rating = Math.min(9.9, Math.round((defendingGK.rating + 0.35) * 10) / 10);
            state.events.unshift({
              minute: Math.max(1, state.minute),
              type: 'save',
              teamSide: defendingGK.side,
              playerId: defendingGK.id,
              playerName: defendingGK.shortName,
              description: `¡Gran parada de ${defendingGK.shortName} bajo palos!`,
            });

            // ~34% of tough saves are parried out for a corner kick!
            if (Math.random() < 0.34) {
              const attTeam = attackingSide === 'home' ? state.homePlayers : state.awayPlayers;
              attStats.corners++;
              const taker = attTeam.filter((p) => !p.redCard && !p.isGK)[0];
              if (taker) {
                const cx = ballAtRight ? PITCH_W - 2.2 : 2.2;
                const cy = ball.y < PITCH_H / 2 ? 2.6 : PITCH_H - 2.6;
                state.pendingSetPiece = {
                  type: 'corner',
                  side: attackingSide,
                  takerId: taker.id,
                  x: cx,
                  y: cy,
                  timer: 0.35,
                };
              }
              ball.vx = 0;
              ball.vy = 0;
              ball.isShot = false;
              return;
            }

            defendingGK.holdTime = 0;
            ball.x = defendingGK.x;
            ball.y = defendingGK.y;
            ball.carrierId = defendingGK.id;
            ball.lastTouchSide = defendingGK.side;
            ball.lastTouchPlayerId = defendingGK.id;
            ball.isShot = false;
            state.decisionCooldown = 0.5;
          }
          return;
        }

        // GOAL!
        const attStats = attackingSide === 'home' ? state.homeStats : state.awayStats;
        if (ball.isShot) attStats.shotsOnTarget++;
        else {
          attStats.shots++;
          attStats.shotsOnTarget++;
        }

        if (attackingSide === 'home') state.homeGoals++;
        else state.awayGoals++;

        const scorer =
          allPlayers.find((p) => p.id === ball.lastTouchPlayerId) ??
          (attackingSide === 'home' ? state.homePlayers[9] : state.awayPlayers[9]);
        const assister =
          ball.lastPasserId && ball.lastPasserId !== scorer?.id
            ? allPlayers.find((p) => p.id === ball.lastPasserId && p.side === attackingSide)
            : undefined;

        if (scorer) scorer.rating = Math.min(10, Math.round((scorer.rating + 1.1) * 10) / 10);
        if (assister) assister.rating = Math.min(10, Math.round((assister.rating + 0.65) * 10) / 10);

        const goalMin = Math.max(1, state.minute);
        const clubName = attackingSide === 'home' ? homeClubName : awayClubName;
        state.events.unshift({
          minute: goalMin,
          type: 'goal',
          teamSide: attackingSide,
          playerId: scorer?.id ?? '',
          playerName: scorer?.shortName ?? 'Delantero',
          assistPlayerId: assister?.id,
          assistPlayerName: assister?.shortName,
          description: assister
            ? `¡GOL de ${scorer?.shortName}! Asistencia medida de ${assister.shortName} para ${clubName}.`
            : `¡GOLAZO de ${scorer?.shortName}! Definición imparable para ${clubName}.`,
        });

        state.lastGoalBanner = {
          scorer: scorer?.shortName ?? 'Gol',
          team: clubName,
          side: attackingSide,
          minute: goalMin,
        };
        state.kickoffSide = attackingSide === 'home' ? 'away' : 'home';
        state.phase = 'GOAL_CELEBRATION';
        state.phaseTimer = 1.4;
        callbacks?.onGoal?.(attackingSide);
        return;
      }

      // Corner or Goal kick (queued cleanly as set piece so nobody gets stuck at corner flag)
      const defendingSide: 'home' | 'away' = attackingSide === 'home' ? 'away' : 'home';
      const defTeam = defendingSide === 'home' ? state.homePlayers : state.awayPlayers;
      const attTeam = attackingSide === 'home' ? state.homePlayers : state.awayPlayers;

      if (ball.lastTouchSide === defendingSide) {
        const attStats = attackingSide === 'home' ? state.homeStats : state.awayStats;
        attStats.corners++;
        const taker = attTeam.filter((p) => !p.redCard && !p.isGK)[0];
        if (taker) {
          const cx = ballAtRight ? PITCH_W - 2.2 : 2.2;
          const cy = ball.y < PITCH_H / 2 ? 2.6 : PITCH_H - 2.6;
          state.pendingSetPiece = {
            type: 'corner',
            side: attackingSide,
            takerId: taker.id,
            x: cx,
            y: cy,
            timer: 0.35,
          };
        }
      } else {
        const gk = defTeam[0];
        if (gk) {
          const defAttDir: 1 | -1 = defendingSide === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
          state.pendingSetPiece = {
            type: 'goalkick',
            side: defendingSide,
            takerId: gk.id,
            x: defAttDir === 1 ? 5.5 : PITCH_W - 5.5,
            y: PITCH_H / 2,
            timer: 0.3,
          };
        }
      }
      ball.vx = 0;
      ball.vy = 0;
      ball.isShot = false;
      ball.offsidePending = null;
      return;
    }

    // Touchlines (top / bottom) -> clean throw-in set piece
    if (ball.y <= 0.8 || ball.y >= PITCH_H - 0.8) {
      const clampedX = Math.max(4, Math.min(PITCH_W - 4, ball.x));
      const clampedY = ball.y <= 0.8 ? 2.0 : PITCH_H - 2.0;
      const throwSide: 'home' | 'away' = ball.lastTouchSide === 'home' ? 'away' : 'home';
      const throwTeam = throwSide === 'home' ? state.homePlayers : state.awayPlayers;
      const nearest = throwTeam
        .filter((p) => !p.redCard && !p.isGK)
        .sort((a, b) => Math.hypot(a.x - clampedX, a.y - clampedY) - Math.hypot(b.x - clampedX, b.y - clampedY))[0];
      if (nearest) {
        state.pendingSetPiece = {
          type: 'throw',
          side: throwSide,
          takerId: nearest.id,
          x: clampedX,
          y: clampedY,
          timer: 0.3,
        };
      }
      ball.x = clampedX;
      ball.y = clampedY;
      ball.vx = 0;
      ball.vy = 0;
      ball.isShot = false;
      ball.offsidePending = null;
      return;
    }

    // Fair distance-sorted loose ball pickup with swept midpoint check so fast passes never tunnel past players
    if (ball.z < 2.2) {
      const midBallX = (prevBallX + ball.x) * 0.5;
      const midBallY = (prevBallY + ball.y) * 0.5;
      const eligible = allPlayers
        .filter((sp) => {
          if (sp.pickupCooldown > 0) return false;
          if (sp.id === ball.lastTouchPlayerId && (ball.isShot || Math.hypot(ball.vx, ball.vy) > 6)) return false;
          // While a shot is in flight, let the goal-line GK save logic handle the duel rather than 100% auto-catching
          if (ball.isShot && sp.isGK) return false;
          const reach = ball.isShot
            ? 0.9
            : sp.isGK
            ? 2.75
            : sp.id === ball.intendedReceiverId
            ? 2.35
            : 1.9;
          const dEnd = Math.hypot(sp.x - ball.x, sp.y - ball.y);
          const dMid = Math.hypot(sp.x - midBallX, sp.y - midBallY);
          return Math.min(dEnd, dMid) < reach;
        })
        .sort((a, b) => {
          const da = Math.hypot(a.x - ball.x, a.y - ball.y) - (a.id === ball.intendedReceiverId ? 0.45 : 0);
          const db = Math.hypot(b.x - ball.x, b.y - ball.y) - (b.id === ball.intendedReceiverId ? 0.45 : 0);
          return da - db + (Math.random() - 0.5) * 0.2;
        });

      const winner = eligible[0];
      if (winner) {
        if (ball.offsidePending) {
          const pending = ball.offsidePending;
          ball.offsidePending = null;
          const sameTeam = winner.side === pending.side;
          const winnerAttDir: 1 | -1 = winner.side === 'home' ? (state.half === 1 ? 1 : -1) : (state.half === 1 ? -1 : 1);
          const isTrackedOffside = Array.isArray(pending.offsideIds)
            ? pending.offsideIds.includes(winner.id)
            : winner.id === pending.targetId ||
              (winnerAttDir === 1 ? winner.x > pending.offsideX - 0.5 : winner.x < pending.offsideX + 0.5);
          const offsideTrigger = sameTeam && isTrackedOffside;

          if (offsideTrigger) {
            const attStats = winner.side === 'home' ? state.homeStats : state.awayStats;
            attStats.offsides = (attStats.offsides ?? 0) + 1;
            const teamName = winner.side === 'home' ? homeClubName : awayClubName;
            const defSide: 'home' | 'away' = winner.side === 'home' ? 'away' : 'home';
            const defTeamName = defSide === 'home' ? homeClubName : awayClubName;
            const minNow = Math.max(1, state.minute);

            state.events.unshift({
              minute: minNow,
              type: 'offside',
              teamSide: winner.side,
              playerId: winner.id,
              playerName: winner.shortName,
              description: `¡Fuera de juego de ${winner.shortName} (${teamName})! Balón para ${defTeamName}.`,
            });

            state.offsideBanner = {
              playerName: winner.shortName,
              teamName,
              side: winner.side,
              minute: minNow,
              lineX: pending.offsideX,
              timer: 2.2,
            };

            const fkX = Math.max(6, Math.min(PITCH_W - 6, winner.x));
            const fkY = Math.max(6, Math.min(PITCH_H - 6, winner.y));
            const defPool = (defSide === 'home' ? state.homePlayers : state.awayPlayers).filter((p) => !p.redCard);
            const taker =
              defPool
                .filter((p) => !p.isGK)
                .sort((a, b) => Math.hypot(a.x - fkX, a.y - fkY) - Math.hypot(b.x - fkX, b.y - fkY))[0] ??
              defPool[0];

            if (taker) {
              state.pendingSetPiece = {
                type: 'freekick',
                side: defSide,
                takerId: taker.id,
                x: fkX,
                y: fkY,
                timer: 1.55,
              };
              ball.lastTouchSide = defSide;
              ball.lastTouchPlayerId = taker.id;
            } else {
              ball.lastTouchSide = defSide;
            }
            ball.carrierId = null;
            ball.intendedReceiverId = null;
            ball.lastPasserId = null;
            ball.x = fkX;
            ball.y = fkY;
            ball.vx = 0;
            ball.vy = 0;
            ball.z = 0;
            ball.trail = [];
            ball.isShot = false;
            callbacks?.onOffside?.(winner.side);
            return;
          }
        }

        if (ball.lastPasserId && ball.lastTouchSide === winner.side) {
          const passStats = winner.side === 'home' ? state.homeStats : state.awayStats;
          passStats.passesCompleted++;
        }
        if (ball.isShot && winner.isGK && winner.side !== ball.lastTouchSide) {
          const attStats = ball.lastTouchSide === 'home' ? state.homeStats : state.awayStats;
          attStats.shotsOnTarget++;
          winner.rating = Math.min(9.9, Math.round((winner.rating + 0.25) * 10) / 10);
        }
        winner.holdTime = 0;
        ball.carrierId = winner.id;
        ball.intendedReceiverId = null;
        ball.lastTouchSide = winner.side;
        ball.lastTouchPlayerId = winner.id;
        ball.isShot = false;
        state.decisionCooldown = 0.24;
      }
    }
  }
}

export function performLiveSubstitution(
  state: MatchSimState,
  side: 'home' | 'away',
  outPlayerId: string,
  inPlayer: Player
): boolean {
  const subsUsed = side === 'home' ? state.homeSubsUsed : state.awaySubsUsed;
  if (subsUsed >= 5) return false;

  const team = side === 'home' ? state.homePlayers : state.awayPlayers;
  const tactics = side === 'home' ? state.homeTactics : state.awayTactics;
  const idx = team.findIndex((p) => p.id === outPlayerId);
  if (idx === -1) return false;

  const outSim = team[idx];
  const slot = FORMATIONS[tactics.formation].slots[outSim.slotIndex];
  const newSim: SimPlayer = {
    id: inPlayer.id,
    clubId: inPlayer.clubId,
    side,
    slotIndex: outSim.slotIndex,
    shortName: inPlayer.shortName,
    shirtNumber: inPlayer.shirtNumber,
    isGK: outSim.isGK,
    x: outSim.x,
    y: outSim.y,
    vx: 0,
    vy: 0,
    targetX: outSim.targetX,
    targetY: outSim.targetY,
    stamina: inPlayer.stamina,
    yellowCard: false,
    redCard: false,
    rating: 6.5,
    pickupCooldown: 0,
    holdTime: 0,
    player: inPlayer,
    fitScore: slot ? getPositionFitScore(inPlayer.position, inPlayer.secondaryPositions, slot) : 0.9,
  };

  team[idx] = newSim;
  tactics.lineup[outSim.slotIndex] = inPlayer.id;
  tactics.bench = tactics.bench.filter((id) => id !== inPlayer.id);
  if (state.ball.carrierId === outPlayerId) {
    state.ball.carrierId = inPlayer.id;
  }

  if (side === 'home') state.homeSubsUsed++;
  else state.awaySubsUsed++;

  state.events.unshift({
    minute: Math.max(1, state.minute),
    type: 'sub',
    teamSide: side,
    playerId: inPlayer.id,
    playerName: inPlayer.shortName,
    assistPlayerId: outPlayerId,
    assistPlayerName: outSim.shortName,
    description: `Cambio: entra ${inPlayer.shortName} por ${outSim.shortName}.`,
  });

  return true;
}

export function extractFinalMatchStats(state: MatchSimState): MatchStats {
  const playerRatings: Record<string, number> = {};
  [...state.homePlayers, ...state.awayPlayers].forEach((sp) => {
    playerRatings[sp.id] = sp.rating;
  });
  return {
    home: { ...state.homeStats, offsides: state.homeStats.offsides ?? 0 },
    away: { ...state.awayStats, offsides: state.awayStats.offsides ?? 0 },
    playerRatings,
  };
}

export function hydrateMatchSimState(raw: unknown): MatchSimState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<MatchSimState>;
  if (
    !Array.isArray(candidate.homePlayers) ||
    !Array.isArray(candidate.awayPlayers) ||
    !candidate.ball ||
    !candidate.homeTactics ||
    !candidate.awayTactics
  ) {
    return null;
  }

  const emptyTeamStats = {
    possession: 50,
    shots: 0,
    shotsOnTarget: 0,
    xg: 0,
    passesCompleted: 0,
    passesAttempted: 0,
    corners: 0,
    tackles: 0,
    fouls: 0,
    offsides: 0,
  };

  return {
    ...(candidate as MatchSimState),
    ball: {
      ...candidate.ball,
      offsidePending: candidate.ball.offsidePending ?? null,
      trail: Array.isArray(candidate.ball.trail) ? candidate.ball.trail : [],
    },
    homeStats: {
      ...emptyTeamStats,
      ...(candidate.homeStats ?? {}),
      offsides: candidate.homeStats?.offsides ?? 0,
    },
    awayStats: {
      ...emptyTeamStats,
      ...(candidate.awayStats ?? {}),
      offsides: candidate.awayStats?.offsides ?? 0,
    },
    events: Array.isArray(candidate.events) ? candidate.events : [],
    offsideBanner: candidate.offsideBanner ?? null,
    lastGoalBanner: candidate.lastGoalBanner ?? null,
    pendingSetPiece: candidate.pendingSetPiece ?? null,
    varReview: candidate.varReview ?? null,
    difficulty: candidate.difficulty ?? 'normal',
  };
}

