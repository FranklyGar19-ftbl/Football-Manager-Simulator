import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowRightLeft,
  CalendarDays,
  Cloud,
  Home,
  Newspaper,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  loadCareerFromCloud,
  saveCareerToCloud,
  saveLiveMatchSnapshotToCloud,
  upsertUserProfile,
} from './services/cloudSave';
import {
  CareerState,
  ChampionsLeagueState,
  Club,
  EuropeanCompetitionId,
  Fixture,
  LiveMatchSnapshot,
  ManagerProfile,
  ManagerTrophyRecord,
  MatchEvent,
  MatchStats,
  Player,
  SimulationRoundSummary,
  TacticsConfig,
  TrainingFocus,
  TransferOffer,
} from './types/football';
import {
  createInitialCareer,
  createNationalCups,
  EURO_COMPETITION_META,
  generateEuroLeaguePhase,
  getCupRoundSlots,
  getEuroKnockoutSlots,
  getEuroLeagueMdSlots,
  getNextFixtureForComp,
  getScheduledNextMatch,
  getUserActiveEuroCompetition,
  UECL_PARTICIPANTS_26_27,
  UEL_PARTICIPANTS_26_27,
} from './data/careerFactory';
import { autoSelectTactics, syncFullBenchForClubs } from './data/playerBuilder';
import {
  buildImmediateSeasonAwards,
  buildPendingBallonDor,
  evaluateManagerAchievements,
  generateIncomingTransferOffers,
  generateManagerOffers,
  getSeasonWindowInfo,
} from './engine/competitionStats';
import {
  advanceCupProgression,
  advanceUclProgression,
  applyCupMatchResult,
  applyMatchResultToCareer,
  applyUclMatchResult,
  restoreClubEnergyFull,
  simulateQuickMatch,
} from './engine/leagueSimulator';
import { MatchSimState } from './engine/matchEngine';
import { CareerSetupView } from './components/CareerSetupView';
import { ClubCrest } from './components/ClubCrest';
import { DashboardHome } from './components/DashboardHome';
import { TacticsBoard } from './components/TacticsBoard';
import { SquadView } from './components/SquadView';
import { LeagueView } from './components/LeagueView';
import { ChampionsLeagueView } from './components/ChampionsLeagueView';
import { NationalCupView } from './components/NationalCupView';
import { TrophiesView } from './components/TrophiesView';
import { CalendarView } from './components/CalendarView';
import { NewsView } from './components/NewsView';
import { getCupIdForLeague, getLeagueTrophyId, TrophyIcon } from './components/TrophyIcon';
import { TransferMarketView } from './components/TransferMarketView';
import { MatchEngineView } from './components/MatchEngineView';
import { PlayerDetailModal } from './components/PlayerDetailModal';
import { CreatePlayerModal } from './components/CreatePlayerModal';
import { AccountModal } from './components/AccountModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SimulationResultModal } from './components/SimulationResultModal';
import { PressConferenceModal } from './components/PressConferenceModal';

const STORAGE_KEY = 'fran_ftbl_career_26_27_v6';

type NavTab = 'home' | 'tactics' | 'squad' | 'competitions' | 'calendar' | 'news' | 'market';
type CompMode = 'ucl' | 'leagues' | 'cup' | 'trophies';

function hydrateCareerState(parsed: CareerState): CareerState {
  const managerName = (parsed.managerName || parsed.managerProfile?.name || 'Míster Fran').trim();
  const baseProfile: ManagerProfile = parsed.managerProfile ?? {
    name: managerName,
    matchesManaged: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    clubsManaged: [parsed.userClubId],
    trophiesWon: [],
    unlockedAchievements: [],
    transfersSigned: 0,
  };

  return {
    ...parsed,
    managerName,
    managerProfile: {
      ...baseProfile,
      name: managerName,
      clubsManaged:
        baseProfile.clubsManaged && baseProfile.clubsManaged.length > 0
          ? baseProfile.clubsManaged
          : [parsed.userClubId],
      trophiesWon: baseProfile.trophiesWon ?? [],
      unlockedAchievements: baseProfile.unlockedAchievements ?? [],
    },
    managerOffers: parsed.managerOffers ?? [],
    clubs: syncFullBenchForClubs(parsed.clubs, parsed.players),
    uel:
      parsed.uel ??
      generateEuroLeaguePhase('uel', EURO_COMPETITION_META.uel.name, UEL_PARTICIPANTS_26_27),
    uecl:
      parsed.uecl ??
      generateEuroLeaguePhase('uecl', EURO_COMPETITION_META.uecl.name, UECL_PARTICIPANTS_26_27),
    cups: parsed.cups ?? createNationalCups(parsed.clubs),
    trophyCabinet: parsed.trophyCabinet ?? [],
    awardHistory: parsed.awardHistory ?? [],
    pendingBallonDor: parsed.pendingBallonDor ?? null,
    incomingOffers: parsed.incomingOffers ?? [],
    unreadNewsCount: parsed.unreadNewsCount ?? 0,
    liveMatch: parsed.liveMatch ?? null,
  };
}

function findFixtureInCareer(career: CareerState | null, fixtureId: string | null): Fixture | null {
  if (!career || !fixtureId) return null;
  const leagueMatch = career.fixtures.find((f) => f.id === fixtureId);
  if (leagueMatch) return leagueMatch;

  const euroList = [career.ucl, career.uel, career.uecl];
  for (const comp of euroList) {
    if (!comp) continue;
    const lm = comp.leagueFixtures.find((f) => f.id === fixtureId);
    if (lm) return lm;
    for (const round of comp.knockoutRounds) {
      const km = round.fixtures.find((f) => f.id === fixtureId);
      if (km) return km;
    }
  }

  if (career.cups) {
    for (const cup of Object.values(career.cups)) {
      for (const round of cup.rounds) {
        const cm = round.fixtures.find((f) => f.id === fixtureId);
        if (cm) return cm;
      }
    }
  }
  return null;
}

function recordUserMatchOutcome(
  profile: ManagerProfile,
  userClubId: string,
  fix: Fixture,
  hg: number,
  ag: number,
  ph?: number,
  pa?: number
): ManagerProfile {
  if (fix.homeClubId !== userClubId && fix.awayClubId !== userClubId) return profile;
  const isHome = fix.homeClubId === userClubId;
  const gf = isHome ? hg : ag;
  const ga = isHome ? ag : hg;
  const wonIn90 = gf > ga;
  const lostIn90 = gf < ga;
  const wonOnPens = gf === ga && ph !== undefined && pa !== undefined && (isHome ? ph > pa : pa > ph);
  const lostOnPens = gf === ga && ph !== undefined && pa !== undefined && (isHome ? pa > ph : ph > pa);

  const won = wonIn90 || wonOnPens;
  const lost = lostIn90 || lostOnPens;
  const draw = !won && !lost;

  return {
    ...profile,
    matchesManaged: profile.matchesManaged + 1,
    wins: profile.wins + (won ? 1 : 0),
    draws: profile.draws + (draw ? 1 : 0),
    losses: profile.losses + (lost ? 1 : 0),
    goalsFor: profile.goalsFor + gf,
    goalsAgainst: profile.goalsAgainst + ga,
  };
}

function autoAdvanceEuroCompRound(
  comp: ChampionsLeagueState,
  clubs: Record<string, Club>,
  players: Record<string, Player>
): void {
  if (comp.phase === 'finished') return;
  const isKnockout = comp.phase === 'knockout';
  const currKo = isKnockout ? comp.knockoutRounds[comp.knockoutRounds.length - 1] : undefined;
  const fixtures = isKnockout
    ? (currKo?.fixtures ?? []).filter((f) => !currKo?.isTwoLegged || f.leg === currKo.currentLeg)
    : comp.leagueFixtures.filter((f) => f.matchday === comp.currentUclMatchday);

  for (const fix of fixtures) {
    if (fix.played) continue;
    const home = clubs[fix.homeClubId];
    const away = clubs[fix.awayClubId];
    if (!home || !away) continue;
    const allowPens = Boolean(isKnockout && currKo && !currKo.isTwoLegged);
    const res = simulateQuickMatch(fix, home, away, players, allowPens);
    fix.played = true;
    fix.homeGoals = res.homeGoals;
    fix.awayGoals = res.awayGoals;
    if (res.penaltiesHome !== undefined && res.penaltiesAway !== undefined) {
      fix.penaltiesHome = res.penaltiesHome;
      fix.penaltiesAway = res.penaltiesAway;
    }
    fix.events = res.events;
    fix.stats = res.stats;
    applyUclMatchResult(fix, res.homeGoals, res.awayGoals, res.events, res.stats, comp, clubs, players);
  }
  advanceUclProgression(comp);
}

export default function App() {
  const [career, setCareer] = useState<CareerState | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('fran_ftbl_career_26_27_v5');
      if (raw) {
        const parsed = JSON.parse(raw) as CareerState;
        if (parsed && parsed.ucl && parsed.clubs && parsed.players) {
          return hydrateCareerState(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const [inSetup, setInSetup] = useState<boolean>(() => !career);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [compMode, setCompMode] = useState<CompMode>('ucl');
  const [activeEuroViewId, setActiveEuroViewId] = useState<EuropeanCompetitionId>(() =>
    career ? getUserActiveEuroCompetition(career) : 'ucl'
  );
  const [trophyInitialSubTab, setTrophyInitialSubTab] = useState<'club' | 'individual' | 'manager'>('club');

  // Auto-resume in-progress match if saved mid-match
  const [playingMatchId, setPlayingMatchId] = useState<string | null>(() => {
    if (career?.liveMatch?.fixtureId) {
      const fix = findFixtureInCareer(career, career.liveMatch.fixtureId);
      const simPhase = (career.liveMatch.simState as Partial<MatchSimState> | undefined)?.phase;
      if (fix && !fix.played && simPhase !== 'FULLTIME') {
        return fix.id;
      }
    }
    return null;
  });

  const [inspectedPlayer, setInspectedPlayer] = useState<Player | null>(null);
  const [createPlayerOpen, setCreatePlayerOpen] = useState<boolean>(false);
  const [simSummary, setSimSummary] = useState<SimulationRoundSummary | null>(null);

  const [pressModalConfig, setPressModalConfig] = useState<{
    isOpen: boolean;
    type: 'pre' | 'post';
    userClub: Club;
    opponentClub: Club;
    homeGoals?: number;
    awayGoals?: number;
    isUserHome?: boolean;
    onComplete: (morale: number, fan: number, summary: string) => void;
  }>({
    isOpen: false,
    type: 'pre',
    userClub: {} as Club,
    opponentClub: {} as Club,
    onComplete: () => {},
  });

  const handleClearNews = () => {
    if (!career) return;
    setCareer({
      ...career,
      news: [],
      unreadNewsCount: 0,
    });
  };

  const handleInitiatePlayMatch = (fix: Fixture) => {
    if (!career || !userClub) {
      setPlayingMatchId(fix.id);
      return;
    }
    const isHome = fix.homeClubId === userClub.id;
    const oppId = isHome ? fix.awayClubId : fix.homeClubId;
    const oppClub = career.clubs[oppId];
    if (!oppClub) {
      setPlayingMatchId(fix.id);
      return;
    }
    setPressModalConfig({
      isOpen: true,
      type: 'pre',
      userClub,
      opponentClub: oppClub,
      onComplete: () => {
        setPressModalConfig((prev) => ({ ...prev, isOpen: false }));
        setPlayingMatchId(fix.id);
      },
    });
  };

  const handleTriggerPostMatchPress = (fix: Fixture, hg: number, ag: number, onDone: () => void) => {
    if (!career || !userClub) {
      onDone();
      return;
    }
    const isHome = fix.homeClubId === userClub.id;
    const oppId = isHome ? fix.awayClubId : fix.homeClubId;
    const oppClub = career.clubs[oppId];
    if (!oppClub) {
      onDone();
      return;
    }
    setPressModalConfig({
      isOpen: true,
      type: 'post',
      userClub,
      opponentClub: oppClub,
      homeGoals: hg,
      awayGoals: ag,
      isUserHome: isHome,
      onComplete: (_m, _f, summary) => {
        setPressModalConfig((prev) => ({ ...prev, isOpen: false }));
        const nextNews = [
          {
            id: `press_${Date.now()}`,
            matchday: career.currentMatchday,
            title: `Rueda de prensa post-partido (${userClub.shortCode} vs ${oppClub.shortCode})`,
            summary,
            type: 'manager' as const,
          },
          ...career.news,
        ];
        setCareer({
          ...career,
          news: nextNews,
        });
        onDone();
      },
    });
  };

  // Firebase Auth & Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [accountOpen, setAccountOpen] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const lastLiveCloudSentRef = useRef<number>(0);

  // Listen to Google Auth changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        upsertUserProfile(career?.managerName).catch(() => {});
        // If user has no local career yet, attempt to restore cloud save automatically
        if (!career) {
          setIsSyncing(true);
          try {
            const cloud = await loadCareerFromCloud();
            if (cloud) {
              const hydrated = hydrateCareerState(cloud);
              setCareer(hydrated);
              setInSetup(false);
              setActiveEuroViewId(getUserActiveEuroCompetition(hydrated));
              if (hydrated.liveMatch?.fixtureId) {
                const liveFix = findFixtureInCareer(hydrated, hydrated.liveMatch.fixtureId);
                const livePhase = (hydrated.liveMatch.simState as Partial<MatchSimState> | undefined)?.phase;
                if (liveFix && !liveFix.played && livePhase !== 'FULLTIME') {
                  setPlayingMatchId(liveFix.id);
                }
              }
              setSyncStatus('Partida restaurada desde tu cuenta de Google.');
            }
          } catch {
            // allow local play even if offline
          } finally {
            setIsSyncing(false);
          }
        }
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // LocalStorage auto-save on every career state change
  useEffect(() => {
    if (career) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(career));
      } catch {
        // ignore quota errors
      }
    }
  }, [career]);

  // Debounced Cloud auto-save whenever signed in and career changes
  useEffect(() => {
    if (!user || !career || inSetup) return;
    if (cloudSyncTimerRef.current) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }
    cloudSyncTimerRef.current = window.setTimeout(() => {
      saveCareerToCloud(career)
        .then(() => {
          setSyncStatus('Sincronizado automáticamente en la nube');
        })
        .catch(() => {
          // silently keep local backup
        });
    }, 1800);
    return () => {
      if (cloudSyncTimerRef.current) window.clearTimeout(cloudSyncTimerRef.current);
    };
  }, [career, user, inSetup]);

  const handleSignInGoogle = async () => {
    setSyncStatus(null);
    setIsSyncing(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await upsertUserProfile(career?.managerName);
      const cloud = await loadCareerFromCloud();
      if (cloud && (!career || inSetup)) {
        const hydrated = hydrateCareerState(cloud);
        setCareer(hydrated);
        setInSetup(false);
        setActiveEuroViewId(getUserActiveEuroCompetition(hydrated));
        if (hydrated.liveMatch?.fixtureId) {
          const liveFix = findFixtureInCareer(hydrated, hydrated.liveMatch.fixtureId);
          const livePhase = (hydrated.liveMatch.simState as Partial<MatchSimState> | undefined)?.phase;
          if (liveFix && !liveFix.played && livePhase !== 'FULLTIME') {
            setPlayingMatchId(liveFix.id);
          }
        }
        setSyncStatus('Sesión iniciada y progreso cargado desde la nube.');
      } else if (career) {
        await saveCareerToCloud(career);
        setSyncStatus(`Conectado como ${cred.user.displayName || cred.user.email} · Partida respaldada.`);
      } else {
        setSyncStatus(`Conectado como ${cred.user.displayName || cred.user.email}.`);
      }
    } catch {
      setSyncStatus('No se pudo completar el inicio de sesión con Google.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSyncStatus('Sesión cerrada.');
  };

  const handleSaveCloudManual = async () => {
    if (!career || !user) return;
    setIsSyncing(true);
    try {
      await saveCareerToCloud(career);
      setSyncStatus('Progreso y estadísticas guardados en la nube.');
    } catch {
      setSyncStatus('Error al guardar en la nube. Tu progreso sigue seguro localmente.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLoadCloudManual = async () => {
    if (!user) return;
    setIsSyncing(true);
    try {
      const cloud = await loadCareerFromCloud();
      if (!cloud) {
        setSyncStatus('Aún no hay una partida guardada en esta cuenta.');
      } else {
        const hydrated = hydrateCareerState(cloud);
        setCareer(hydrated);
        setInSetup(false);
        setActiveEuroViewId(getUserActiveEuroCompetition(hydrated));
        if (hydrated.liveMatch?.fixtureId) {
          const liveFix = findFixtureInCareer(hydrated, hydrated.liveMatch.fixtureId);
          const livePhase = (hydrated.liveMatch.simState as Partial<MatchSimState> | undefined)?.phase;
          if (liveFix && !liveFix.played && livePhase !== 'FULLTIME') {
            setPlayingMatchId(liveFix.id);
          }
        }
        setSyncStatus('Partida cargada correctamente desde la nube.');
        setAccountOpen(false);
      }
    } catch {
      setSyncStatus('No se pudo cargar desde la nube.');
    } finally {
      setIsSyncing(false);
    }
  };

  const userClub = career ? career.clubs[career.userClubId] : null;
  const userPlayers = useMemo(() => {
    if (!career || !userClub) return [];
    return Object.values(career.players).filter((p) => p.clubId === userClub.id);
  }, [career, userClub]);

  const nextUserFixture = useMemo(() => {
    if (!career || !userClub) return null;
    return (
      career.fixtures.find(
        (f) =>
          f.leagueId === career.activeLeagueId &&
          f.matchday === career.currentMatchday &&
          !f.played &&
          (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
      ) ?? null
    );
  }, [career, userClub]);

  const activeEuroCompId = useMemo(
    () => (career ? getUserActiveEuroCompetition(career) : 'ucl'),
    [career]
  );

  const nextUserUclFixture = useMemo(() => {
    if (!career || !userClub) return null;
    const comp =
      activeEuroCompId === 'ucl'
        ? career.ucl
        : activeEuroCompId === 'uel'
        ? career.uel
        : career.uecl;
    return getNextFixtureForComp(comp, userClub.id);
  }, [career, userClub, activeEuroCompId]);

  const nextUserCupFixture = useMemo(() => {
    if (!career || !userClub || !career.cups) return null;
    const cup = career.cups[career.activeLeagueId];
    if (!cup || cup.phase !== 'active') return null;
    const currRound = cup.rounds[cup.rounds.length - 1];
    return (
      currRound?.fixtures.find(
        (f) =>
          !f.played &&
          (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
      ) ?? null
    );
  }, [career, userClub]);

  const scheduledMatch = useMemo(() => {
    if (!career) return null;
    return getScheduledNextMatch(career);
  }, [career]);

  const activeMatchFixture = useMemo(
    () => findFixtureInCareer(career, playingMatchId),
    [career, playingMatchId]
  );

  const activeUclTieContext = useMemo(() => {
    if (
      !career ||
      !activeMatchFixture ||
      (activeMatchFixture.competition !== 'ucl' &&
        activeMatchFixture.competition !== 'uel' &&
        activeMatchFixture.competition !== 'uecl')
    ) {
      return { isDecisive: false, firstLeg: undefined as { homeGoals: number; awayGoals: number } | undefined };
    }
    const comp =
      activeMatchFixture.competition === 'ucl'
        ? career.ucl
        : activeMatchFixture.competition === 'uel'
        ? career.uel
        : career.uecl;
    if (!comp) return { isDecisive: false, firstLeg: undefined };
    for (const round of comp.knockoutRounds) {
      if (round.fixtures.some((f) => f.id === activeMatchFixture.id)) {
        if (!round.isTwoLegged) {
          return { isDecisive: true, firstLeg: undefined };
        }
        if (activeMatchFixture.leg === 2 && activeMatchFixture.tieId) {
          const leg1 = round.fixtures.find(
            (f) => f.tieId === activeMatchFixture.tieId && f.leg === 1
          );
          if (leg1) {
            return {
              isDecisive: true,
              firstLeg: { homeGoals: leg1.homeGoals, awayGoals: leg1.awayGoals },
            };
          }
        }
      }
    }
    return { isDecisive: false, firstLeg: undefined };
  }, [career, activeMatchFixture]);

  const handleSaveLiveSnapshot = (snapshot: LiveMatchSnapshot) => {
    setCareer((prev) => (prev ? { ...prev, liveMatch: snapshot } : prev));
    if (user && Date.now() - lastLiveCloudSentRef.current > 8000) {
      lastLiveCloudSentRef.current = Date.now();
      saveLiveMatchSnapshotToCloud(snapshot).catch(() => {});
    }
  };

  const handleSelectClub = (clubId: string, managerName: string) => {
    const fresh = createInitialCareer(clubId, managerName);
    const initialOffers = generateIncomingTransferOffers(
      clubId,
      fresh.clubs,
      fresh.players,
      1,
      [],
      1
    );
    const offerNews =
      initialOffers.length > 0
        ? initialOffers.map((off) => ({
            id: `news_${off.id}`,
            matchday: 1,
            title: `Oferta entrante por ${fresh.players[off.playerId]?.shortName ?? 'jugador'}`,
            summary: `${fresh.clubs[off.fromClubId]?.name ?? 'Un club'} ofrece €${off.offerAmount.toFixed(1)}M durante el Mercado de Verano.`,
            type: 'transfer' as const,
          }))
        : [];
    const nextCareer: CareerState = {
      ...fresh,
      incomingOffers: initialOffers,
      unreadNewsCount: 1 + offerNews.length,
      news: [...offerNews, ...fresh.news],
    };
    setCareer(nextCareer);
    setActiveEuroViewId(getUserActiveEuroCompetition(nextCareer));
    setInSetup(false);
    setActiveTab('home');
    setPlayingMatchId(null);
    if (user) {
      saveCareerToCloud(nextCareer).catch(() => {});
    }
  };

  const handleUpdateManagerName = (newName: string) => {
    if (!career) return;
    const clean = newName.trim();
    if (!clean) return;
    setCareer((prev) =>
      prev
        ? {
            ...prev,
            managerName: clean,
            managerProfile: prev.managerProfile
              ? { ...prev.managerProfile, name: clean }
              : undefined,
          }
        : prev
    );
    if (user) upsertUserProfile(clean).catch(() => {});
  };

  const handleUpdateTactics = (nextTactics: TacticsConfig) => {
    if (!career || !userClub) return;
    setCareer({
      ...career,
      clubs: {
        ...career.clubs,
        [userClub.id]: {
          ...userClub,
          tactics: nextTactics,
        },
      },
    });
  };

  const handleRestoreEnergy = () => {
    if (!career || !userClub) return;
    const nextPlayers = restoreClubEnergyFull(userClub.id, career.players);
    setCareer({
      ...career,
      players: nextPlayers,
    });
  };

  const handleUpdateDifficulty = (diff: 'facil' | 'normal' | 'dificil' | 'leyenda') => {
    if (!career) return;
    setCareer({
      ...career,
      difficulty: diff,
    });
  };

  const handleRunTraining = (focus: TrainingFocus) => {
    if (!career || !userClub || career.trainedThisWeek) return;
    const nextPlayers = { ...career.players };
    Object.values(nextPlayers).forEach((p) => {
      if (p.clubId !== userClub.id) return;
      const updated = { ...p, attributes: { ...p.attributes } };
      if (focus === 'recuperacion') {
        updated.stamina = Math.min(100, updated.stamina + 20);
      } else if (focus === 'equilibrado') {
        updated.stamina = Math.min(100, updated.stamina + 8);
        updated.morale = Math.min(99, updated.morale + 2);
      } else if (focus === 'ataque') {
        updated.attributes.tiro = Math.min(99, updated.attributes.tiro + 1);
        updated.form = Math.min(99, updated.form + 3);
      } else if (focus === 'defensa') {
        updated.attributes.defensa = Math.min(99, updated.attributes.defensa + 1);
        updated.form = Math.min(99, updated.form + 3);
      } else if (focus === 'posesion') {
        updated.attributes.pase = Math.min(99, updated.attributes.pase + 1);
        updated.morale = Math.min(99, updated.morale + 3);
      } else if (focus === 'fisico') {
        updated.attributes.fisico = Math.min(99, updated.attributes.fisico + 1);
        updated.attributes.ritmo = Math.min(99, updated.attributes.ritmo + 1);
      }
      nextPlayers[p.id] = updated;
    });

    const focusLabels: Record<TrainingFocus, string> = {
      equilibrado: 'Sesión equilibrada',
      ataque: 'Definición y ataque',
      defensa: 'Solidez defensiva',
      posesion: 'Control y posesión',
      fisico: 'Potencia física',
      recuperacion: 'Recuperación activa',
    };

    const newTrainingNews = {
      id: `tr_week_${career.currentMatchday}_${Date.now()}`,
      matchday: career.currentMatchday,
      title: `${userClub.name} completa sesión de ${focusLabels[focus]}`,
      summary: `El cuerpo técnico optimiza el rendimiento del plantel antes de la Jornada ${career.currentMatchday}.`,
      type: 'training' as const,
    };

    setCareer({
      ...career,
      players: nextPlayers,
      trainingFocus: focus,
      trainedThisWeek: true,
      unreadNewsCount: (career.unreadNewsCount ?? 0) + 1,
      news: [newTrainingNews, ...career.news].slice(0, 40),
    });
  };

  const finalizeMatchday = (
    userFixtureId: string | null,
    userHomeGoals: number,
    userAwayGoals: number,
    userEvents: MatchEvent[],
    userStats: MatchStats | null
  ) => {
    if (!career) return;
    const nextClubs = JSON.parse(JSON.stringify(career.clubs)) as typeof career.clubs;
    const nextPlayers = JSON.parse(JSON.stringify(career.players)) as typeof career.players;
    const nextFixtures = career.fixtures.map((f) => ({ ...f }));
    const md = career.currentMatchday;

    let nextManagerProfile: ManagerProfile = career.managerProfile
      ? {
          ...career.managerProfile,
          clubsManaged: [...career.managerProfile.clubsManaged],
          trophiesWon: [...career.managerProfile.trophiesWon],
          unlockedAchievements: [...career.managerProfile.unlockedAchievements],
        }
      : {
          name: career.managerName || 'Entrenador',
          matchesManaged: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          clubsManaged: [career.userClubId],
          trophiesWon: [],
          unlockedAchievements: [],
          transfersSigned: 0,
        };

    let headline = `Jornada ${md} completada`;
    let summary = 'Se han disputado todos los encuentros de la jornada.';
    let simulatedUserFix: Fixture | null = null;

    for (const fix of nextFixtures) {
      if (fix.matchday !== md || fix.played) continue;

      if (userFixtureId && fix.id === userFixtureId && userStats) {
        fix.played = true;
        fix.homeGoals = userHomeGoals;
        fix.awayGoals = userAwayGoals;
        fix.events = userEvents;
        fix.stats = userStats;
        applyMatchResultToCareer(fix, userHomeGoals, userAwayGoals, userEvents, userStats, nextClubs, nextPlayers);
        nextManagerProfile = recordUserMatchOutcome(
          nextManagerProfile,
          career.userClubId,
          fix,
          userHomeGoals,
          userAwayGoals
        );
        const hName = nextClubs[fix.homeClubId]?.name ?? '';
        const aName = nextClubs[fix.awayClubId]?.name ?? '';
        headline = `${hName} ${userHomeGoals}-${userAwayGoals} ${aName}`;
        summary = `Finalizado el encuentro de la Jornada ${md} en ${nextClubs[fix.homeClubId]?.stadium}.`;
      } else {
        const home = nextClubs[fix.homeClubId];
        const away = nextClubs[fix.awayClubId];
        if (!home || !away) continue;
        const res = simulateQuickMatch(fix, home, away, nextPlayers);
        fix.played = true;
        fix.homeGoals = res.homeGoals;
        fix.awayGoals = res.awayGoals;
        fix.events = res.events;
        fix.stats = res.stats;
        applyMatchResultToCareer(fix, res.homeGoals, res.awayGoals, res.events, res.stats, nextClubs, nextPlayers);

        if (fix.homeClubId === career.userClubId || fix.awayClubId === career.userClubId) {
          simulatedUserFix = { ...fix };
          nextManagerProfile = recordUserMatchOutcome(
            nextManagerProfile,
            career.userClubId,
            fix,
            res.homeGoals,
            res.awayGoals
          );
          headline = `${home.name} ${res.homeGoals}-${res.awayGoals} ${away.name}`;
          summary = `Resultado oficial de la Jornada ${md}.`;
        }
      }
    }

    const extraNews: CareerState['news'] = [];
    const activeLeagueFixtures = nextFixtures.filter(
      (f) => f.leagueId === career.activeLeagueId && f.matchday === md && f.played
    );

    // Auto-advance parallel UEFA / Cup rounds whose calendar slots have passed when user is NOT playing in them
    const nextUcl = JSON.parse(JSON.stringify(career.ucl)) as ChampionsLeagueState;
    const nextUel = career.uel
      ? (JSON.parse(JSON.stringify(career.uel)) as ChampionsLeagueState)
      : generateEuroLeaguePhase('uel', EURO_COMPETITION_META.uel.name, UEL_PARTICIPANTS_26_27);
    const nextUecl = career.uecl
      ? (JSON.parse(JSON.stringify(career.uecl)) as ChampionsLeagueState)
      : generateEuroLeaguePhase('uecl', EURO_COMPETITION_META.uecl.name, UECL_PARTICIPANTS_26_27);

    const euroMdSlots = getEuroLeagueMdSlots(career.totalMatchdays);
    const euroKoSlots = getEuroKnockoutSlots(career.totalMatchdays);

    [nextUcl, nextUel, nextUecl].forEach((comp) => {
      if (comp.phase === 'league') {
        const threshold = euroMdSlots[Math.min(euroMdSlots.length - 1, Math.max(0, comp.currentUclMatchday - 1))];
        const hasUserPending = getNextFixtureForComp(comp, career.userClubId) !== null;
        if (md >= threshold && !hasUserPending) {
          autoAdvanceEuroCompRound(comp, nextClubs, nextPlayers);
        }
      } else if (comp.phase === 'knockout') {
        const ko = comp.knockoutRounds[comp.knockoutRounds.length - 1];
        if (ko) {
          const idx = Math.min(euroKoSlots.length - 1, ko.roundIndex * 2 + ((ko.currentLeg ?? 1) - 1));
          const hasUserPending = getNextFixtureForComp(comp, career.userClubId) !== null;
          if (md >= euroKoSlots[idx] && !hasUserPending) {
            autoAdvanceEuroCompRound(comp, nextClubs, nextPlayers);
          }
        }
      }
    });

    // Advance AI National Cups for non-active leagues on cup slots
    const nextCups = JSON.parse(JSON.stringify(career.cups ?? {})) as NonNullable<CareerState['cups']>;
    const cupSlots = getCupRoundSlots(career.totalMatchdays);
    Object.values(nextCups).forEach((cup) => {
      if (cup.phase !== 'active') return;
      const round = cup.rounds[cup.rounds.length - 1];
      if (!round) return;
      const threshold = cupSlots[Math.min(cupSlots.length - 1, Math.max(0, round.roundIndex))];
      const hasUserPending =
        cup.leagueId === career.activeLeagueId &&
        round.fixtures.some((f) => !f.played && (f.homeClubId === career.userClubId || f.awayClubId === career.userClubId));
      if (md >= threshold && !hasUserPending) {
        for (const f of round.fixtures) {
          if (f.played) continue;
          const h = nextClubs[f.homeClubId];
          const a = nextClubs[f.awayClubId];
          if (!h || !a) continue;
          const res = simulateQuickMatch(f, h, a, nextPlayers, true);
          f.played = true;
          f.homeGoals = res.homeGoals;
          f.awayGoals = res.awayGoals;
          f.penaltiesHome = res.penaltiesHome;
          f.penaltiesAway = res.penaltiesAway;
          f.events = res.events;
          f.stats = res.stats;
          applyCupMatchResult(f, res.homeGoals, res.awayGoals, res.events, res.stats, nextClubs, nextPlayers);
        }
        advanceCupProgression(cup);
      }
    });

    // Spot standout big win or multi-goal star performance
    let topStarEvent: { name: string; goals: number; clubName: string } | null = null;
    for (const fix of activeLeagueFixtures) {
      const goalCounts: Record<string, { name: string; goals: number; clubName: string }> = {};
      for (const ev of fix.events) {
        if (ev.type === 'goal') {
          const cid = ev.teamSide === 'home' ? fix.homeClubId : fix.awayClubId;
          if (!goalCounts[ev.playerId]) {
            goalCounts[ev.playerId] = {
              name: ev.playerName,
              goals: 0,
              clubName: nextClubs[cid]?.shortCode ?? '',
            };
          }
          goalCounts[ev.playerId].goals += 1;
        }
      }
      Object.values(goalCounts).forEach((entry) => {
        if (entry.goals >= 2 && (!topStarEvent || entry.goals > topStarEvent.goals)) {
          topStarEvent = entry;
        }
      });
    }

    if (topStarEvent) {
      const star = topStarEvent as { name: string; goals: number; clubName: string };
      extraNews.push({
        id: `star_md_${md}_${Date.now()}`,
        matchday: md,
        title: `Exhibición de ${star.name} (${star.clubName}) con ${star.goals} goles`,
        summary: `Actuación estelar en la Jornada ${md} que impulsa su candidatura a los premios individuales de la temporada.`,
        type: 'league',
      });
    }

    const nextCabinet = [...(career.trophyCabinet ?? [])];
    if (md >= career.totalMatchdays) {
      const leagueClubs = Object.values(nextClubs)
        .filter((c) => c.leagueId === career.activeLeagueId)
        .sort((a, b) => {
          if (b.standings.points !== a.standings.points) return b.standings.points - a.standings.points;
          const dgA = a.standings.gf - a.standings.ga;
          const dgB = b.standings.gf - b.standings.ga;
          return dgB !== dgA ? dgB - dgA : b.standings.gf - a.standings.gf;
        });
      const leagueWinner = leagueClubs[0];
      const leagueObj = career.leagues.find((l) => l.id === career.activeLeagueId);
      if (leagueWinner) {
        extraNews.unshift({
          id: `champ_league_${md}_${Date.now()}`,
          matchday: md,
          title: `¡${leagueWinner.name} campeón de ${leagueObj?.name ?? 'Liga'}!`,
          summary: `Cierra la campaña ${career.seasonLabel} con ${leagueWinner.standings.points} puntos en lo más alto de la tabla.`,
          type: 'league',
        });
      }
      if (leagueWinner && leagueWinner.id === career.userClubId) {
        const trophyRec = {
          id: `trophy_league_${career.season}_${career.activeLeagueId}`,
          trophyId: getLeagueTrophyId(career.activeLeagueId),
          title: leagueObj?.name ?? 'Liga Nacional',
          season: career.seasonLabel,
          clubId: leagueWinner.id,
        };
        nextCabinet.push(trophyRec);
        const mgrTrophy: ManagerTrophyRecord = {
          ...trophyRec,
          clubName: leagueWinner.name,
        };
        if (!nextManagerProfile.trophiesWon.some((t) => t.id === mgrTrophy.id)) {
          nextManagerProfile.trophiesWon.push(mgrTrophy);
        }
      }
    }

    const nextMd = md + 1;
    let nextAwardHistory = [...(career.awardHistory ?? [])];
    let nextPendingBallon = career.pendingBallonDor ?? null;

    if (nextMd >= 9 && nextPendingBallon && nextPendingBallon.candidates.length > 0) {
      const winner = nextPendingBallon.candidates[0];
      const awardRec = {
        id: `award_${nextPendingBallon.season}_ballon_dor`,
        awardId: 'ballon_dor' as const,
        title: 'Balón de Oro',
        season: nextPendingBallon.seasonLabel,
        playerId: winner.playerId,
        playerName: winner.playerName,
        clubId: winner.clubId,
        statLabel: winner.statLabel,
      };
      nextAwardHistory = [awardRec, ...nextAwardHistory];
      if (nextPlayers[winner.playerId]) {
        const existingAwards = nextPlayers[winner.playerId].awardsWon ?? [];
        nextPlayers[winner.playerId] = {
          ...nextPlayers[winner.playerId],
          awardsWon: [awardRec, ...existingAwards],
        };
      }
      extraNews.unshift({
        id: `gala_oct_${nextPendingBallon.season}_${Date.now()}`,
        matchday: md,
        title: `Gala de Octubre: ¡${winner.playerName} gana el Balón de Oro ${nextPendingBallon.seasonLabel}!`,
        summary: `Tras sus estadísticas de ${winner.goals} goles, ${winner.assists} asistencias y nota ${winner.avgRating.toFixed(2)}, ${winner.playerName} recibe el máximo galardón individual.`,
        type: 'award',
      });
      nextPendingBallon = null;
    }

    // Real-life Transfer Windows lifecycle & Incoming Transfer Offers
    const prevWindow = getSeasonWindowInfo(md, career.totalMatchdays);
    const nextWindow = getSeasonWindowInfo(nextMd, career.totalMatchdays);
    let nextOffers: TransferOffer[] = (career.incomingOffers ?? []).map((o) =>
      o.status === 'pending' && (!nextWindow.isMarketOpen || o.expiresMatchday < nextMd)
        ? { ...o, status: 'expired' }
        : o
    );

    if (prevWindow.isMarketOpen && !nextWindow.isMarketOpen) {
      extraNews.unshift({
        id: `market_close_${md}_${Date.now()}`,
        matchday: md,
        title:
          prevWindow.windowType === 'summer'
            ? 'Cierre oficial del Mercado de Verano'
            : 'Cierre oficial del Mercado de Invierno',
        summary:
          prevWindow.windowType === 'summer'
            ? 'Finaliza agosto y se cierra la ventana estival. El mercado volverá a abrir en enero.'
            : 'Finaliza enero y quedan cerrados los fichajes hasta la próxima temporada.',
        type: 'transfer',
      });
    } else if (!prevWindow.isMarketOpen && nextWindow.isMarketOpen && nextMd <= career.totalMatchdays) {
      extraNews.unshift({
        id: `market_open_${nextMd}_${Date.now()}`,
        matchday: nextMd,
        title: '¡Se abre el Mercado de Invierno!',
        summary: 'Comienza enero y los clubes pueden volver a fichar, vender y recibir ofertas.',
        type: 'transfer',
      });
    }

    if (nextWindow.isMarketOpen && nextMd <= career.totalMatchdays) {
      const freshOffers = generateIncomingTransferOffers(
        career.userClubId,
        nextClubs,
        nextPlayers,
        nextMd,
        nextOffers,
        Math.random() < 0.65 ? 1 : 0
      );
      if (freshOffers.length > 0) {
        nextOffers = [...freshOffers, ...nextOffers];
        freshOffers.forEach((off) => {
          const pName = nextPlayers[off.playerId]?.shortName ?? 'un jugador';
          const cName = nextClubs[off.fromClubId]?.name ?? 'Un club rival';
          extraNews.unshift({
            id: `offer_news_${off.id}`,
            matchday: md,
            title: `Oferta de ${cName} por ${pName}`,
            summary: `${cName} ha presentado una oferta formal de €${off.offerAmount.toFixed(1)}M. Responde desde la pestaña Mercado.`,
            type: 'transfer',
          });
        });
      }
    }

    // Periodic Manager Coaching Offers from other clubs
    let nextManagerOffers = (career.managerOffers ?? []).map((mo) =>
      mo.status === 'pending' && mo.expiresMatchday < nextMd
        ? { ...mo, status: 'expired' as const }
        : mo
    );
    if (nextMd >= 4 && nextMd <= career.totalMatchdays && (nextMd % 5 === 0 || Math.random() < 0.18)) {
      const generatedMgrOffers = generateManagerOffers(
        {
          ...career,
          clubs: nextClubs,
          managerProfile: nextManagerProfile,
          managerOffers: nextManagerOffers,
          currentMatchday: nextMd,
        },
        1
      );
      if (generatedMgrOffers.length > 0) {
        nextManagerOffers = [...generatedMgrOffers, ...nextManagerOffers];
        generatedMgrOffers.forEach((mo) => {
          extraNews.unshift({
            id: `mgr_news_${mo.id}`,
            matchday: md,
            title: `Propuesta de banquillo: ${mo.clubName} busca a ${nextManagerProfile.name}`,
            summary: `${mo.clubName} te ofrece dirigir su proyecto deportivo. Acepta o rechaza desde el menú Resumen.`,
            type: 'league',
          });
        });
      }
    }

    const matchNewsEntry = {
      id: `md_${md}_${Date.now()}`,
      matchday: md,
      title: headline,
      summary,
      type: 'match' as const,
    };
    const addedNews = [...extraNews, matchNewsEntry];

    const updatedCareerBase: CareerState = {
      ...career,
      clubs: nextClubs,
      players: nextPlayers,
      fixtures: nextFixtures,
      ucl: nextUcl,
      uel: nextUel,
      uecl: nextUecl,
      cups: nextCups,
      currentMatchday: nextMd,
      trainedThisWeek: false,
      trophyCabinet: nextCabinet,
      awardHistory: nextAwardHistory,
      pendingBallonDor: nextPendingBallon,
      incomingOffers: nextOffers.slice(0, 20),
      managerOffers: nextManagerOffers.slice(0, 12),
      managerProfile: nextManagerProfile,
      unreadNewsCount: (career.unreadNewsCount ?? 0) + addedNews.length,
      news: [...addedNews, ...career.news].slice(0, 40),
      liveMatch: null,
    };
    updatedCareerBase.managerProfile = {
      ...nextManagerProfile,
      unlockedAchievements: evaluateManagerAchievements(updatedCareerBase),
    };

    setCareer(updatedCareerBase);
    setPlayingMatchId(null);

    if (!userFixtureId) {
      const leagueObj = career.leagues.find((l) => l.id === career.activeLeagueId);
      setSimSummary({
        roundLabel: `${leagueObj?.name ?? 'Liga'} · Jornada ${md}`,
        competition: 'league',
        competitionTitle: leagueObj?.name ?? 'Liga Nacional',
        userFixture: simulatedUserFix,
        notableFixtures: activeLeagueFixtures
          .filter((f) => f.id !== simulatedUserFix?.id)
          .slice(0, 4),
        headline,
        summary,
      });
    } else {
      setActiveTab('home');
    }
  };

  const finalizeEuroRound = (
    compId: EuropeanCompetitionId,
    userFixtureId: string | null,
    userHomeGoals: number,
    userAwayGoals: number,
    userEvents: MatchEvent[],
    userStats: MatchStats | null,
    userPenaltiesHome?: number,
    userPenaltiesAway?: number
  ) => {
    if (!career) return;
    const targetComp =
      compId === 'ucl' ? career.ucl : compId === 'uel' ? career.uel : career.uecl;
    if (!targetComp || targetComp.phase === 'finished') return;

    const nextClubs = JSON.parse(JSON.stringify(career.clubs)) as typeof career.clubs;
    const nextPlayers = JSON.parse(JSON.stringify(career.players)) as typeof career.players;
    const nextComp = JSON.parse(JSON.stringify(targetComp)) as ChampionsLeagueState;
    const compMeta = EURO_COMPETITION_META[compId];

    let nextManagerProfile: ManagerProfile = career.managerProfile
      ? {
          ...career.managerProfile,
          clubsManaged: [...career.managerProfile.clubsManaged],
          trophiesWon: [...career.managerProfile.trophiesWon],
          unlockedAchievements: [...career.managerProfile.unlockedAchievements],
        }
      : {
          name: career.managerName || 'Entrenador',
          matchesManaged: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          clubsManaged: [career.userClubId],
          trophiesWon: [],
          unlockedAchievements: [],
          transfersSigned: 0,
        };

    const isKnockout = nextComp.phase === 'knockout';
    const currentKoRound = isKnockout
      ? nextComp.knockoutRounds[nextComp.knockoutRounds.length - 1]
      : undefined;

    const targetFixtures = isKnockout
      ? (currentKoRound?.fixtures ?? []).filter(
          (f) => !currentKoRound?.isTwoLegged || f.leg === currentKoRound.currentLeg
        )
      : nextComp.leagueFixtures.filter((f) => f.matchday === nextComp.currentUclMatchday);

    const roundLabel = isKnockout
      ? `${compMeta.shortName} · ${currentKoRound?.roundName ?? 'Eliminatoria'} (${
          currentKoRound?.isTwoLegged ? (currentKoRound.currentLeg === 1 ? 'Ida' : 'Vuelta') : 'Final'
        })`
      : `${compMeta.shortName} · Fase de Liga J${nextComp.currentUclMatchday}`;

    let headline = `${roundLabel} completada`;
    let summary = `Se han disputado los encuentros de la ${compMeta.name} ${career.seasonLabel}.`;
    let simulatedUserFix: Fixture | null = null;

    for (const fix of targetFixtures) {
      if (fix.played) continue;

      if (userFixtureId && fix.id === userFixtureId && userStats) {
        fix.played = true;
        fix.homeGoals = userHomeGoals;
        fix.awayGoals = userAwayGoals;
        if (userPenaltiesHome !== undefined && userPenaltiesAway !== undefined) {
          fix.penaltiesHome = userPenaltiesHome;
          fix.penaltiesAway = userPenaltiesAway;
        }
        fix.events = userEvents;
        fix.stats = userStats;
        applyUclMatchResult(fix, userHomeGoals, userAwayGoals, userEvents, userStats, nextComp, nextClubs, nextPlayers);
        nextManagerProfile = recordUserMatchOutcome(
          nextManagerProfile,
          career.userClubId,
          fix,
          userHomeGoals,
          userAwayGoals,
          userPenaltiesHome,
          userPenaltiesAway
        );
        const hName = nextClubs[fix.homeClubId]?.name ?? '';
        const aName = nextClubs[fix.awayClubId]?.name ?? '';
        const penNote =
          fix.penaltiesHome !== undefined && fix.penaltiesAway !== undefined
            ? ` (Pen. ${fix.penaltiesHome}-${fix.penaltiesAway})`
            : '';
        headline = `${compId.toUpperCase()}: ${hName} ${userHomeGoals}-${userAwayGoals} ${aName}${penNote}`;
        summary = `${fix.uclRoundName ?? compMeta.name}.`;
      } else {
        const home = nextClubs[fix.homeClubId];
        const away = nextClubs[fix.awayClubId];
        if (!home || !away) continue;
        const allowPensOnDraw = Boolean(isKnockout && currentKoRound && !currentKoRound.isTwoLegged);
        const res = simulateQuickMatch(fix, home, away, nextPlayers, allowPensOnDraw);
        fix.played = true;
        fix.homeGoals = res.homeGoals;
        fix.awayGoals = res.awayGoals;
        if (res.penaltiesHome !== undefined && res.penaltiesAway !== undefined) {
          fix.penaltiesHome = res.penaltiesHome;
          fix.penaltiesAway = res.penaltiesAway;
        }
        fix.events = res.events;
        fix.stats = res.stats;
        applyUclMatchResult(fix, res.homeGoals, res.awayGoals, res.events, res.stats, nextComp, nextClubs, nextPlayers);

        if (fix.homeClubId === career.userClubId || fix.awayClubId === career.userClubId) {
          simulatedUserFix = { ...fix };
          nextManagerProfile = recordUserMatchOutcome(
            nextManagerProfile,
            career.userClubId,
            fix,
            res.homeGoals,
            res.awayGoals,
            res.penaltiesHome,
            res.penaltiesAway
          );
          headline = `${compId.toUpperCase()}: ${home.name} ${res.homeGoals}-${res.awayGoals} ${away.name}`;
          summary = `${fix.uclRoundName ?? compMeta.name} disputada.`;
        }
      }
    }

    advanceUclProgression(nextComp);

    const nextCabinet = [...(career.trophyCabinet ?? [])];
    if (nextComp.phase === 'finished' && nextComp.championClubId) {
      const champ = nextClubs[nextComp.championClubId];
      if (champ) {
        headline = `¡${champ.name} campeón de la ${compMeta.name}!`;
        summary = `${champ.name} conquista la ${compMeta.name} ${career.seasonLabel}.`;
        if (champ.id === career.userClubId) {
          const trophyRec = {
            id: `trophy_${compId}_${career.season}`,
            trophyId: compId,
            title: compMeta.name,
            season: career.seasonLabel,
            clubId: champ.id,
          };
          nextCabinet.push(trophyRec);
          const mgrTrophy: ManagerTrophyRecord = {
            ...trophyRec,
            clubName: champ.name,
          };
          if (!nextManagerProfile.trophiesWon.some((t) => t.id === mgrTrophy.id)) {
            nextManagerProfile.trophiesWon.push(mgrTrophy);
          }
        }
      }
    }

    const updatedCareer: CareerState = {
      ...career,
      clubs: nextClubs,
      players: nextPlayers,
      ucl: compId === 'ucl' ? nextComp : career.ucl,
      uel: compId === 'uel' ? nextComp : career.uel,
      uecl: compId === 'uecl' ? nextComp : career.uecl,
      trophyCabinet: nextCabinet,
      managerProfile: nextManagerProfile,
      unreadNewsCount: (career.unreadNewsCount ?? 0) + 1,
      news: [
        {
          id: `${compId}_${Date.now()}`,
          matchday: career.currentMatchday,
          title: headline,
          summary,
          type: 'ucl' as const,
        },
        ...career.news,
      ].slice(0, 40),
      liveMatch: null,
    };
    updatedCareer.managerProfile = {
      ...nextManagerProfile,
      unlockedAchievements: evaluateManagerAchievements(updatedCareer),
    };

    setCareer(updatedCareer);
    setPlayingMatchId(null);

    if (!userFixtureId) {
      setSimSummary({
        roundLabel,
        competition: compId,
        competitionTitle: compMeta.name,
        userFixture: simulatedUserFix,
        notableFixtures: targetFixtures
          .filter((f) => f.played && f.id !== simulatedUserFix?.id)
          .slice(0, 4),
        headline,
        summary,
      });
    } else {
      setActiveEuroViewId(compId);
      setActiveTab('competitions');
      setCompMode('ucl');
    }
  };

  const finalizeCupRound = (
    leagueId: string,
    userFixtureId: string | null,
    userHomeGoals: number,
    userAwayGoals: number,
    userEvents: MatchEvent[],
    userStats: MatchStats | null,
    userPenaltiesHome?: number,
    userPenaltiesAway?: number
  ) => {
    if (!career || !career.cups?.[leagueId]) return;
    const nextClubs = JSON.parse(JSON.stringify(career.clubs)) as typeof career.clubs;
    const nextPlayers = JSON.parse(JSON.stringify(career.players)) as typeof career.players;
    const nextCups = JSON.parse(JSON.stringify(career.cups)) as NonNullable<typeof career.cups>;
    const cup = nextCups[leagueId];
    if (!cup || cup.phase === 'finished') return;

    const currentRound = cup.rounds[cup.rounds.length - 1];
    if (!currentRound) return;

    let nextManagerProfile: ManagerProfile = career.managerProfile
      ? {
          ...career.managerProfile,
          clubsManaged: [...career.managerProfile.clubsManaged],
          trophiesWon: [...career.managerProfile.trophiesWon],
          unlockedAchievements: [...career.managerProfile.unlockedAchievements],
        }
      : {
          name: career.managerName || 'Entrenador',
          matchesManaged: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          clubsManaged: [career.userClubId],
          trophiesWon: [],
          unlockedAchievements: [],
          transfersSigned: 0,
        };

    let headline = `${cup.name}: ${currentRound.roundName} completada`;
    let summary = `Resultados oficiales de ${cup.name} (${career.seasonLabel}).`;
    let simulatedUserFix: Fixture | null = null;

    for (const fix of currentRound.fixtures) {
      if (fix.played) continue;

      if (userFixtureId && fix.id === userFixtureId && userStats) {
        fix.played = true;
        fix.homeGoals = userHomeGoals;
        fix.awayGoals = userAwayGoals;
        if (userPenaltiesHome !== undefined && userPenaltiesAway !== undefined) {
          fix.penaltiesHome = userPenaltiesHome;
          fix.penaltiesAway = userPenaltiesAway;
        }
        fix.events = userEvents;
        fix.stats = userStats;
        applyCupMatchResult(fix, userHomeGoals, userAwayGoals, userEvents, userStats, nextClubs, nextPlayers);
        nextManagerProfile = recordUserMatchOutcome(
          nextManagerProfile,
          career.userClubId,
          fix,
          userHomeGoals,
          userAwayGoals,
          userPenaltiesHome,
          userPenaltiesAway
        );
        const hName = nextClubs[fix.homeClubId]?.name ?? '';
        const aName = nextClubs[fix.awayClubId]?.name ?? '';
        const penNote =
          fix.penaltiesHome !== undefined && fix.penaltiesAway !== undefined
            ? ` (Pen. ${fix.penaltiesHome}-${fix.penaltiesAway})`
            : '';
        headline = `${cup.name}: ${hName} ${userHomeGoals}-${userAwayGoals} ${aName}${penNote}`;
        summary = `${currentRound.roundName} disputada.`;
      } else {
        const home = nextClubs[fix.homeClubId];
        const away = nextClubs[fix.awayClubId];
        if (!home || !away) continue;
        const res = simulateQuickMatch(fix, home, away, nextPlayers, true);
        fix.played = true;
        fix.homeGoals = res.homeGoals;
        fix.awayGoals = res.awayGoals;
        if (res.penaltiesHome !== undefined && res.penaltiesAway !== undefined) {
          fix.penaltiesHome = res.penaltiesHome;
          fix.penaltiesAway = res.penaltiesAway;
        }
        fix.events = res.events;
        fix.stats = res.stats;
        applyCupMatchResult(fix, res.homeGoals, res.awayGoals, res.events, res.stats, nextClubs, nextPlayers);

        if (fix.homeClubId === career.userClubId || fix.awayClubId === career.userClubId) {
          simulatedUserFix = { ...fix };
          nextManagerProfile = recordUserMatchOutcome(
            nextManagerProfile,
            career.userClubId,
            fix,
            res.homeGoals,
            res.awayGoals,
            res.penaltiesHome,
            res.penaltiesAway
          );
          headline = `${cup.name}: ${home.name} ${res.homeGoals}-${res.awayGoals} ${away.name}`;
          summary = `${currentRound.roundName} resuelta.`;
        }
      }
    }

    advanceCupProgression(cup);

    const nextCabinet = [...(career.trophyCabinet ?? [])];
    if (cup.championClubId) {
      const champ = nextClubs[cup.championClubId];
      if (champ) {
        headline = `¡${champ.name} campeón de ${cup.name}!`;
        summary = `${champ.name} levanta el trofeo oficial de ${cup.name} ${career.seasonLabel}.`;
        if (champ.id === career.userClubId) {
          const trophyRec = {
            id: `trophy_cup_${career.season}_${cup.id}`,
            trophyId: getCupIdForLeague(cup.leagueId),
            title: cup.name,
            season: career.seasonLabel,
            clubId: champ.id,
          };
          nextCabinet.push(trophyRec);
          const mgrTrophy: ManagerTrophyRecord = {
            ...trophyRec,
            clubName: champ.name,
          };
          if (!nextManagerProfile.trophiesWon.some((t) => t.id === mgrTrophy.id)) {
            nextManagerProfile.trophiesWon.push(mgrTrophy);
          }
        }
      }
    }

    const updatedCareer: CareerState = {
      ...career,
      clubs: nextClubs,
      players: nextPlayers,
      cups: nextCups,
      trophyCabinet: nextCabinet,
      managerProfile: nextManagerProfile,
      unreadNewsCount: (career.unreadNewsCount ?? 0) + 1,
      news: [
        {
          id: `cup_${cup.id}_${Date.now()}`,
          matchday: career.currentMatchday,
          title: headline,
          summary,
          type: 'cup' as const,
        },
        ...career.news,
      ].slice(0, 40),
      liveMatch: null,
    };
    updatedCareer.managerProfile = {
      ...nextManagerProfile,
      unlockedAchievements: evaluateManagerAchievements(updatedCareer),
    };

    setCareer(updatedCareer);
    setPlayingMatchId(null);

    if (!userFixtureId) {
      setSimSummary({
        roundLabel: `${cup.name} · ${currentRound.roundName}`,
        competition: 'cup',
        competitionTitle: cup.name,
        userFixture: simulatedUserFix,
        notableFixtures: currentRound.fixtures
          .filter((f) => f.played && f.id !== simulatedUserFix?.id)
          .slice(0, 4),
        headline,
        summary,
      });
    } else {
      setActiveTab('competitions');
      setCompMode('cup');
    }
  };

  const handleQuickSimScheduledMatch = () => {
    if (!career || !scheduledMatch) {
      finalizeMatchday(null, 0, 0, [], null);
      return;
    }
    if (scheduledMatch.kind === 'ucl' || scheduledMatch.kind === 'uel' || scheduledMatch.kind === 'uecl') {
      finalizeEuroRound(scheduledMatch.kind, null, 0, 0, [], null);
    } else if (scheduledMatch.kind === 'cup') {
      finalizeCupRound(career.activeLeagueId, null, 0, 0, [], null);
    } else {
      finalizeMatchday(null, 0, 0, [], null);
    }
  };

  const handleAcceptManagerOffer = (offerId: string) => {
    if (!career) return;
    const offer = (career.managerOffers ?? []).find((o) => o.id === offerId && o.status === 'pending');
    if (!offer) return;
    const newClub = career.clubs[offer.clubId];
    if (!newClub) return;

    const leagueClubCount = Object.values(career.clubs).filter((c) => c.leagueId === offer.leagueId).length;
    const newTotalMatchdays = Math.max(10, (leagueClubCount - 1) * 2);

    // Synchronize currentMatchday to the new club's next unplayed league fixture
    const nextClubFix = career.fixtures
      .filter(
        (f) =>
          f.leagueId === offer.leagueId &&
          !f.played &&
          (f.homeClubId === newClub.id || f.awayClubId === newClub.id)
      )
      .sort((a, b) => a.matchday - b.matchday)[0];
    const alignedMatchday = nextClubFix ? nextClubFix.matchday : newTotalMatchdays + 1;

    const prevProfile = career.managerProfile ?? {
      name: career.managerName || 'Entrenador',
      matchesManaged: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      clubsManaged: [career.userClubId],
      trophiesWon: [],
      unlockedAchievements: [],
      transfersSigned: 0,
    };

    const nextClubsManaged = prevProfile.clubsManaged.includes(newClub.id)
      ? prevProfile.clubsManaged
      : [...prevProfile.clubsManaged, newClub.id];

    const updatedProfile: ManagerProfile = {
      ...prevProfile,
      clubsManaged: nextClubsManaged,
    };

    const nextCareer: CareerState = {
      ...career,
      userClubId: newClub.id,
      activeLeagueId: offer.leagueId,
      currentMatchday: alignedMatchday,
      totalMatchdays: newTotalMatchdays,
      trainedThisWeek: false,
      incomingOffers: [],
      managerOffers: (career.managerOffers ?? []).map((o) =>
        o.id === offerId
          ? { ...o, status: 'accepted' as const }
          : o.status === 'pending'
          ? { ...o, status: 'expired' as const }
          : o
      ),
      managerProfile: updatedProfile,
      unreadNewsCount: (career.unreadNewsCount ?? 0) + 1,
      news: [
        {
          id: `mgr_accept_${offer.id}_${Date.now()}`,
          matchday: alignedMatchday,
          title: `¡${career.managerName} nuevo entrenador de ${newClub.name}!`,
          summary: `Tras aceptar la propuesta oficial, asumes el mando de ${newClub.name} manteniendo intacto tu historial y vitrina como técnico.`,
          type: 'manager' as const,
        },
        ...career.news,
      ].slice(0, 40),
      liveMatch: null,
    };
    updatedProfile.unlockedAchievements = evaluateManagerAchievements(nextCareer);

    setCareer(nextCareer);
    setActiveEuroViewId(getUserActiveEuroCompetition(nextCareer));
    setPlayingMatchId(null);
    setActiveTab('home');
  };

  const handleRejectManagerOffer = (offerId: string) => {
    if (!career) return;
    setCareer({
      ...career,
      managerOffers: (career.managerOffers ?? []).map((o) =>
        o.id === offerId ? { ...o, status: 'rejected' as const } : o
      ),
    });
  };

  const handleStartNextSeason = () => {
    if (!career) return;
    const immediateAwards = buildImmediateSeasonAwards(career);
    const pendingBallon = buildPendingBallonDor(career);
    const bootWinner = immediateAwards.find((a) => a.awardId === 'golden_boot');

    const fresh = createInitialCareer(career.userClubId, career.managerName);
    const preservedClubs = { ...fresh.clubs };
    Object.keys(preservedClubs).forEach((cid) => {
      if (career.clubs[cid]) {
        preservedClubs[cid].budget = career.clubs[cid].budget;
        preservedClubs[cid].tactics = career.clubs[cid].tactics;
      }
    });
    const preservedPlayers = { ...career.players };
    Object.values(preservedPlayers).forEach((p) => {
      p.stamina = 100;
      p.seasonStats = {
        played: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        yellowCards: 0,
        redCards: 0,
        ratingSum: 0,
      };
    });

    immediateAwards.forEach((aw) => {
      const target = preservedPlayers[aw.playerId];
      if (target) {
        preservedPlayers[aw.playerId] = {
          ...target,
          awardsWon: [aw, ...(target.awardsWon ?? [])],
        };
      }
    });

    const syncedClubs = syncFullBenchForClubs(preservedClubs, preservedPlayers);
    const nextSeasonNum = career.season + 1;
    const startYear = 2025 + nextSeasonNum;
    const nextSeasonLabel = `${startYear}/${String(startYear + 1).slice(-2)}`;

    const openingOffers = generateIncomingTransferOffers(
      career.userClubId,
      syncedClubs,
      preservedPlayers,
      1,
      [],
      1
    );

    const seasonNews: CareerState['news'] = [
      {
        id: `season_${nextSeasonNum}`,
        matchday: 1,
        title: `Comienza la Temporada ${nextSeasonLabel} · Mercado de Verano Abierto`,
        summary:
          'Ventana de fichajes de verano abierta hasta la Jornada 4. El Balón de Oro se entregará en la Gala de Octubre.',
        type: 'league',
      },
    ];

    if (bootWinner) {
      seasonNews.push({
        id: `gala_stats_${career.season}`,
        matchday: 1,
        title: `Premios estadísticos ${career.seasonLabel}: ${bootWinner.playerName} Bota de Oro`,
        summary: `${bootWinner.playerName} (${bootWinner.statLabel}) conquista la Bota de Oro. El ganador del Balón de Oro permanece secreto hasta octubre.`,
        type: 'award',
      });
    }

    openingOffers.forEach((off) => {
      seasonNews.push({
        id: `news_open_off_${off.id}`,
        matchday: 1,
        title: `Oferta entrante por ${preservedPlayers[off.playerId]?.shortName ?? 'jugador'}`,
        summary: `${syncedClubs[off.fromClubId]?.name ?? 'Un club'} ofrece €${off.offerAmount.toFixed(1)}M en el inicio del Mercado de Verano.`,
        type: 'transfer',
      });
    });

    setCareer({
      ...fresh,
      season: nextSeasonNum,
      seasonLabel: nextSeasonLabel,
      clubs: syncedClubs,
      players: preservedPlayers,
      cups: createNationalCups(syncedClubs),
      trophyCabinet: career.trophyCabinet ?? [],
      awardHistory: [...immediateAwards, ...(career.awardHistory ?? [])],
      pendingBallonDor: pendingBallon,
      incomingOffers: openingOffers,
      managerProfile: career.managerProfile,
      managerOffers: [],
      unreadNewsCount: seasonNews.length,
      news: seasonNews,
      liveMatch: null,
    });
  };

  const handleBuyPlayer = (player: Player, price: number): { ok: boolean; message: string } => {
    if (!career || !userClub) return { ok: false, message: 'Carrera no inicializada.' };
    const win = getSeasonWindowInfo(career.currentMatchday, career.totalMatchdays);
    if (!win.isMarketOpen) {
      return { ok: false, message: `El mercado está cerrado. ${win.nextWindowHint}.` };
    }
    if (userClub.budget < price) {
      return { ok: false, message: `Presupuesto insuficiente. Necesitas €${price.toFixed(1)}M.` };
    }
    const sellerClub = career.clubs[player.clubId];
    const sellerPlayers = Object.values(career.players).filter((p) => p.clubId === player.clubId);
    if (sellerPlayers.length <= 13) {
      return { ok: false, message: `${sellerClub?.name ?? 'El club'} no puede quedarse con menos de 13 jugadores.` };
    }

    const nextPlayers = {
      ...career.players,
      [player.id]: { ...player, clubId: userClub.id },
    };
    const nextSellerPlayers = Object.values(nextPlayers).filter((p) => p.clubId === player.clubId);

    const nextClubs = {
      ...career.clubs,
      [userClub.id]: {
        ...userClub,
        budget: Math.round((userClub.budget - price) * 10) / 10,
        tactics: {
          ...userClub.tactics,
          bench: [...userClub.tactics.bench, player.id],
        },
      },
      [player.clubId]: {
        ...sellerClub,
        budget: Math.round((sellerClub.budget + price) * 10) / 10,
        tactics: autoSelectTactics(nextSellerPlayers, sellerClub.tactics.formation, sellerClub.tactics.style, sellerClub.tactics),
      },
    };

    const nextProfile = career.managerProfile
      ? { ...career.managerProfile, transfersSigned: career.managerProfile.transfersSigned + 1 }
      : undefined;

    setCareer({
      ...career,
      clubs: nextClubs,
      players: nextPlayers,
      managerProfile: nextProfile,
      unreadNewsCount: (career.unreadNewsCount ?? 0) + 1,
      news: [
        {
          id: `tr_in_${player.id}_${Date.now()}`,
          matchday: career.currentMatchday,
          title: `Fichaje oficial: ${player.name}`,
          summary: `${userClub.name} incorpora a ${player.shortName} procedente de ${sellerClub?.name} por €${price.toFixed(1)}M.`,
          type: 'transfer' as const,
        },
        ...career.news,
      ].slice(0, 40),
    });

    return { ok: true, message: `¡${player.name} ha fichado por ${userClub.name} por €${price.toFixed(1)}M!` };
  };

  const handleSellPlayer = (player: Player, price: number): { ok: boolean; message: string } => {
    if (!career || !userClub) return { ok: false, message: 'Carrera no inicializada.' };
    const win = getSeasonWindowInfo(career.currentMatchday, career.totalMatchdays);
    if (!win.isMarketOpen) {
      return { ok: false, message: `El mercado está cerrado. ${win.nextWindowHint}.` };
    }
    if (userPlayers.length <= 13) {
      return { ok: false, message: 'No puedes vender más jugadores; necesitas al menos 13 efectivos.' };
    }

    const buyerPool = Object.values(career.clubs)
      .filter((c) => c.id !== userClub.id && c.budget >= price * 0.5)
      .sort((a, b) => b.budget - a.budget);
    const buyerClub = buyerPool[0] ?? Object.values(career.clubs).find((c) => c.id !== userClub.id)!;

    const nextPlayers = {
      ...career.players,
      [player.id]: { ...player, clubId: buyerClub.id },
    };

    const remainingUserPlayers = Object.values(nextPlayers).filter((p) => p.clubId === userClub.id);
    const updatedUserTactics =
      userClub.tactics.lineup.includes(player.id)
        ? autoSelectTactics(remainingUserPlayers, userClub.tactics.formation, userClub.tactics.style, userClub.tactics)
        : {
            ...userClub.tactics,
            bench: userClub.tactics.bench.filter((id) => id !== player.id),
          };

    const nextClubs = {
      ...career.clubs,
      [userClub.id]: {
        ...userClub,
        budget: Math.round((userClub.budget + price) * 10) / 10,
        tactics: updatedUserTactics,
      },
    };

    setCareer({
      ...career,
      clubs: nextClubs,
      players: nextPlayers,
      incomingOffers: (career.incomingOffers ?? []).map((o) =>
        o.playerId === player.id && o.status === 'pending' ? { ...o, status: 'expired' } : o
      ),
      unreadNewsCount: (career.unreadNewsCount ?? 0) + 1,
      news: [
        {
          id: `tr_out_${player.id}_${Date.now()}`,
          matchday: career.currentMatchday,
          title: `Traspaso cerrado: ${player.shortName}`,
          summary: `${player.name} deja ${userClub.name} rumbo a ${buyerClub.name} por €${price.toFixed(1)}M.`,
          type: 'transfer' as const,
        },
        ...career.news,
      ].slice(0, 40),
    });

    return { ok: true, message: `Has traspasado a ${player.name} a ${buyerClub.name} por €${price.toFixed(1)}M.` };
  };

  const handleAcceptOffer = (offerId: string): { ok: boolean; message: string } => {
    if (!career || !userClub) return { ok: false, message: 'Carrera no inicializada.' };
    const win = getSeasonWindowInfo(career.currentMatchday, career.totalMatchdays);
    if (!win.isMarketOpen) {
      return { ok: false, message: `El mercado está cerrado. ${win.nextWindowHint}.` };
    }
    const offer = (career.incomingOffers ?? []).find((o) => o.id === offerId && o.status === 'pending');
    if (!offer) return { ok: false, message: 'La oferta ya no está disponible.' };

    const player = career.players[offer.playerId];
    const buyerClub = career.clubs[offer.fromClubId];
    if (!player || !buyerClub || player.clubId !== userClub.id) {
      return { ok: false, message: 'El jugador ya no pertenece a tu club.' };
    }
    if (userPlayers.length <= 13) {
      return { ok: false, message: 'No puedes aceptar la oferta; necesitas al menos 13 jugadores.' };
    }

    const nextPlayers = {
      ...career.players,
      [player.id]: { ...player, clubId: buyerClub.id },
    };
    const remainingUserPlayers = Object.values(nextPlayers).filter((p) => p.clubId === userClub.id);
    const updatedUserTactics = userClub.tactics.lineup.includes(player.id)
      ? autoSelectTactics(remainingUserPlayers, userClub.tactics.formation, userClub.tactics.style, userClub.tactics)
      : {
          ...userClub.tactics,
          bench: userClub.tactics.bench.filter((id) => id !== player.id),
        };

    const buyerPlayers = Object.values(nextPlayers).filter((p) => p.clubId === buyerClub.id);
    const nextClubs = {
      ...career.clubs,
      [userClub.id]: {
        ...userClub,
        budget: Math.round((userClub.budget + offer.offerAmount) * 10) / 10,
        tactics: updatedUserTactics,
      },
      [buyerClub.id]: {
        ...buyerClub,
        budget: Math.max(0, Math.round((buyerClub.budget - offer.offerAmount) * 10) / 10),
        tactics: autoSelectTactics(buyerPlayers, buyerClub.tactics.formation, buyerClub.tactics.style, buyerClub.tactics),
      },
    };

    const nextOffers = (career.incomingOffers ?? []).map((o) =>
      o.id === offerId
        ? { ...o, status: 'accepted' as const }
        : o.playerId === player.id && o.status === 'pending'
        ? { ...o, status: 'expired' as const }
        : o
    );

    setCareer({
      ...career,
      clubs: nextClubs,
      players: nextPlayers,
      incomingOffers: nextOffers,
      unreadNewsCount: (career.unreadNewsCount ?? 0) + 1,
      news: [
        {
          id: `offer_acc_${offerId}_${Date.now()}`,
          matchday: career.currentMatchday,
          title: `Oferta aceptada: ${player.shortName} ficha por ${buyerClub.name}`,
          summary: `${userClub.name} ingresa €${offer.offerAmount.toFixed(1)}M por el traspaso de ${player.name}.`,
          type: 'transfer' as const,
        },
        ...career.news,
      ].slice(0, 40),
    });

    return { ok: true, message: `Has aceptado €${offer.offerAmount.toFixed(1)}M de ${buyerClub.name} por ${player.name}.` };
  };

  const handleRejectOffer = (offerId: string) => {
    if (!career) return;
    setCareer({
      ...career,
      incomingOffers: (career.incomingOffers ?? []).map((o) =>
        o.id === offerId ? { ...o, status: 'rejected' as const } : o
      ),
    });
  };

  const handleCreatePlayer = (newPlayer: Player) => {
    if (!career) return;
    const targetClub = career.clubs[newPlayer.clubId];
    if (!targetClub) return;

    const nextPlayers = {
      ...career.players,
      [newPlayer.id]: newPlayer,
    };

    const updatedBench = [...targetClub.tactics.bench, newPlayer.id];

    const nextClubs = {
      ...career.clubs,
      [targetClub.id]: {
        ...targetClub,
        tactics: {
          ...targetClub.tactics,
          bench: updatedBench,
        },
      },
    };

    setCareer({
      ...career,
      clubs: nextClubs,
      players: nextPlayers,
      unreadNewsCount: (career.unreadNewsCount ?? 0) + 1,
      news: [
        {
          id: `custom_news_${newPlayer.id}`,
          matchday: career.currentMatchday,
          title: `Nuevo talento creado: ${newPlayer.name}`,
          summary: `${newPlayer.name} (${newPlayer.position}, Media ${newPlayer.overall}) se incorpora a ${targetClub.name}.`,
          type: 'transfer' as const,
        },
        ...career.news,
      ].slice(0, 40),
    });
  };

  if (inSetup || !career || !userClub) {
    return (
      <>
        <CareerSetupView
          hasSavedCareer={Boolean(career)}
          initialManagerName={career?.managerName ?? ''}
          user={user}
          onSignInGoogle={handleSignInGoogle}
          onOpenAccount={() => setAccountOpen(true)}
          onContinueCareer={() => setInSetup(false)}
          onSelectClub={handleSelectClub}
        />
        <AccountModal
          isOpen={accountOpen}
          user={user}
          authLoading={authLoading}
          syncStatus={syncStatus}
          isSyncing={isSyncing}
          managerName={career?.managerName ?? user?.displayName ?? 'Míster Fran'}
          hasActiveCareer={Boolean(career)}
          onUpdateManagerName={handleUpdateManagerName}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
          onSaveCloud={handleSaveCloudManual}
          onLoadCloud={handleLoadCloudManual}
          onClose={() => setAccountOpen(false)}
        />
        <OfflineIndicator />
      </>
    );
  }

  const navItems: { id: NavTab; label: string; shortLabel: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Resumen', shortLabel: 'Resumen', icon: Home },
    { id: 'tactics', label: 'Tácticas', shortLabel: 'Tácticas', icon: Shield },
    { id: 'squad', label: 'Plantilla', shortLabel: 'Plantilla', icon: Users },
    { id: 'competitions', label: 'Torneos', shortLabel: 'Torneos', icon: Trophy },
    { id: 'calendar', label: 'Calendario', shortLabel: 'Agenda', icon: CalendarDays },
    { id: 'news', label: 'Noticias', shortLabel: 'Noticias', icon: Newspaper },
    { id: 'market', label: 'Mercado', shortLabel: 'Mercado', icon: ArrowRightLeft },
  ];

  const unreadNewsCount = career.unreadNewsCount ?? 0;
  const pendingOffersCount = (career.incomingOffers ?? []).filter((o) => o.status === 'pending').length;

  const openNavTab = (tab: NavTab) => {
    setActiveTab(tab);
    if (tab === 'news' && unreadNewsCount > 0) {
      setCareer((prev) => (prev ? { ...prev, unreadNewsCount: 0 } : prev));
    }
  };

  const handleDashboardNavigate = (
    tab:
      | 'tactics'
      | 'squad'
      | 'league'
      | 'cup'
      | 'ucl'
      | 'trophies'
      | 'awards'
      | 'manager'
      | 'calendar'
      | 'news'
      | 'market',
    euroComp?: EuropeanCompetitionId
  ) => {
    if (tab === 'league') {
      setCompMode('leagues');
      openNavTab('competitions');
    } else if (tab === 'cup') {
      setCompMode('cup');
      openNavTab('competitions');
    } else if (tab === 'ucl') {
      setActiveEuroViewId(euroComp ?? activeEuroCompId);
      setCompMode('ucl');
      openNavTab('competitions');
    } else if (tab === 'trophies') {
      setTrophyInitialSubTab('club');
      setCompMode('trophies');
      openNavTab('competitions');
    } else if (tab === 'manager') {
      setTrophyInitialSubTab('manager');
      setCompMode('trophies');
      openNavTab('competitions');
    } else if (tab === 'awards') {
      setTrophyInitialSubTab('individual');
      setCompMode('trophies');
      openNavTab('competitions');
    } else {
      openNavTab(tab);
    }
  };

  const userCup = career.cups?.[career.activeLeagueId];
  const scheduledCtaStyle =
    scheduledMatch?.kind === 'ucl'
      ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
      : scheduledMatch?.kind === 'uel'
      ? 'bg-orange-400 hover:bg-orange-300 text-slate-950'
      : scheduledMatch?.kind === 'cup'
      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950';

  const scheduledCtaLabel =
    scheduledMatch?.kind === 'ucl'
      ? 'Jugar Champions'
      : scheduledMatch?.kind === 'uel'
      ? 'Jugar Europa League'
      : scheduledMatch?.kind === 'uecl'
      ? 'Jugar Conference'
      : scheduledMatch?.kind === 'cup'
      ? 'Jugar Copa'
      : 'Jugar Partido';

  return (
    <div className="min-h-screen bg-[#0B1117] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract (single compact sticky row across mobile & desktop) */}
      <header className="sticky top-0 z-30 bg-[#0B1117]/95 backdrop-blur border-b border-white/10">
        <div
          className={`max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-6 ${
            playingMatchId ? 'px-3 sm:px-6 h-12 sm:h-14' : 'px-3 sm:px-6 h-14 sm:h-16'
          }`}
        >
          {/* Zone 1: Brand Wordmark */}
          <button
            onClick={() => {
              if (!playingMatchId) openNavTab('home');
            }}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
          >
            Fran_Ftbl
          </button>

          {/* Zone 2: Single-Line Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const badgeCount =
                item.id === 'news'
                  ? unreadNewsCount
                  : item.id === 'market'
                  ? pendingOffersCount
                  : 0;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (!playingMatchId) openNavTab(item.id);
                  }}
                  disabled={Boolean(playingMatchId)}
                  className={`relative inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer disabled:opacity-40 ${
                    activeTab === item.id && !playingMatchId
                      ? 'text-white border-emerald-400'
                      : 'text-slate-400 border-transparent hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className="text-[10px] font-mono-num font-bold text-rose-400"
                      aria-label="Nuevas notificaciones"
                    >
                      ({badgeCount})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            {playingMatchId ? (
              <button
                onClick={() => setPlayingMatchId(null)}
                className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                Salir del Partido
              </button>
            ) : scheduledMatch ? (
              <button
                onClick={() => setPlayingMatchId(scheduledMatch.fixture.id)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${scheduledCtaStyle}`}
              >
                {scheduledCtaLabel}
              </button>
            ) : (
              <button
                onClick={handleStartNextSeason}
                className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-slate-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                Nueva Temporada
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Club Context Bar */}
      {!playingMatchId && (
        <div className="bg-[#0E151E] border-b border-white/8">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <ClubCrest club={userClub} size={26} />
              <span className="font-semibold text-white truncate max-w-[140px] sm:max-w-none">{userClub.name}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-sky-300 font-medium truncate max-w-[120px] sm:max-w-none">DT: {career.managerName}</span>
              <span aria-hidden="true" className="text-slate-600 hidden sm:inline">·</span>
              <span className="text-slate-400 hidden sm:inline">
                Temporada {career.seasonLabel ?? '2026/27'} · Jornada {Math.min(career.currentMatchday, career.totalMatchdays)}/{career.totalMatchdays}
              </span>
              <span aria-hidden="true" className="text-slate-600 hidden md:inline">·</span>
              <span className="font-mono-num text-emerald-400 font-semibold hidden md:inline">
                Presupuesto €{userClub.budget.toFixed(1)}M
              </span>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <span className="text-slate-400 font-mono-num sm:hidden">
                J{Math.min(career.currentMatchday, career.totalMatchdays)}/{career.totalMatchdays}
              </span>
              <PWAInstallButton variant="bar" />
              <button
                onClick={() => setAccountOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors cursor-pointer touch-manipulation"
              >
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span>{user ? user.displayName?.split(' ')[0] || 'Google' : 'Google'}</span>
              </button>
              <button
                onClick={() => setInSetup(true)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer touch-manipulation"
              >
                Cambiar Club
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main
        className={`flex-1 max-w-7xl w-full mx-auto ${
          playingMatchId ? 'px-2 sm:px-6 py-2 sm:py-3.5' : 'px-3 sm:px-6 pt-4 sm:pt-5 pb-24 md:pb-6'
        }`}
      >
        {activeMatchFixture ? (
          <MatchEngineView
            key={activeMatchFixture.id}
            fixture={activeMatchFixture}
            homeClub={career.clubs[activeMatchFixture.homeClubId]}
            awayClub={career.clubs[activeMatchFixture.awayClubId]}
            userClubId={career.userClubId}
            allPlayers={career.players}
            uclTieFirstLeg={activeUclTieContext.firstLeg}
            isUclDecisiveMatch={activeUclTieContext.isDecisive}
            initialSnapshot={
              career.liveMatch?.fixtureId === activeMatchFixture.id
                ? (career.liveMatch.simState as MatchSimState)
                : null
            }
            onSaveSnapshot={handleSaveLiveSnapshot}
            onMatchComplete={(hg, ag, evs, st, ph, pa) => {
              handleTriggerPostMatchPress(activeMatchFixture, hg, ag, () => {
                if (
                  activeMatchFixture.competition === 'ucl' ||
                  activeMatchFixture.competition === 'uel' ||
                  activeMatchFixture.competition === 'uecl'
                ) {
                  finalizeEuroRound(activeMatchFixture.competition, activeMatchFixture.id, hg, ag, evs, st, ph, pa);
                } else if (activeMatchFixture.competition === 'cup') {
                  finalizeCupRound(activeMatchFixture.leagueId, activeMatchFixture.id, hg, ag, evs, st, ph, pa);
                } else {
                  finalizeMatchday(activeMatchFixture.id, hg, ag, evs, st);
                }
              });
            }}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <DashboardHome
                career={career}
                nextFixture={nextUserFixture}
                nextUclFixture={nextUserUclFixture}
                nextCupFixture={nextUserCupFixture}
                scheduledMatch={scheduledMatch}
                onPlayMatch={() => nextUserFixture && handleInitiatePlayMatch(nextUserFixture)}
                onPlayUclMatch={(fix) => handleInitiatePlayMatch(fix)}
                onPlayCupMatch={(fix) => handleInitiatePlayMatch(fix)}
                onPlayScheduledMatch={() => scheduledMatch && handleInitiatePlayMatch(scheduledMatch.fixture)}
                onQuickSimScheduledMatch={handleQuickSimScheduledMatch}
                onQuickSimMatchday={() => finalizeMatchday(null, 0, 0, [], null)}
                onRunTraining={handleRunTraining}
                onRestoreEnergy={handleRestoreEnergy}
                onAcceptManagerOffer={handleAcceptManagerOffer}
                onRejectManagerOffer={handleRejectManagerOffer}
                onStartNextSeason={handleStartNextSeason}
                onNavigate={handleDashboardNavigate}
                onInspectPlayer={setInspectedPlayer}
                onUpdateDifficulty={handleUpdateDifficulty}
              />
            )}
            {activeTab === 'tactics' && (
              <TacticsBoard
                club={userClub}
                players={userPlayers}
                onUpdateTactics={handleUpdateTactics}
                onInspectPlayer={setInspectedPlayer}
              />
            )}
            {activeTab === 'squad' && (
              <SquadView
                club={userClub}
                players={userPlayers}
                onInspectPlayer={setInspectedPlayer}
                onOpenCreatePlayer={() => setCreatePlayerOpen(true)}
                onRestoreEnergy={handleRestoreEnergy}
              />
            )}
            {activeTab === 'competitions' && (
              <div className="space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 bg-[#121A24] border border-white/10 rounded-lg max-w-full overflow-x-auto no-scrollbar">
                    <button
                      onClick={() => setCompMode('ucl')}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        compMode === 'ucl'
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <TrophyIcon trophyId={activeEuroViewId} size={18} />
                      <span>Competiciones UEFA</span>
                    </button>
                    <button
                      onClick={() => setCompMode('leagues')}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        compMode === 'leagues'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <TrophyIcon trophyId={getLeagueTrophyId(career.activeLeagueId)} size={18} />
                      <span>Ligas del Mundo</span>
                    </button>
                    <button
                      onClick={() => setCompMode('cup')}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        compMode === 'cup'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <TrophyIcon trophyId={getCupIdForLeague(career.activeLeagueId)} size={18} />
                      <span>{userCup?.name ?? 'Copa Nacional'}</span>
                    </button>
                    <button
                      onClick={() => setCompMode('trophies')}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        compMode === 'trophies'
                          ? 'bg-white text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <TrophyIcon trophyId="premier" size={18} />
                      <span>Títulos, DT y Premios</span>
                    </button>
                  </div>
                </div>

                {compMode === 'ucl' ? (
                  <ChampionsLeagueView
                    career={career}
                    activeCompId={activeEuroViewId}
                    onChangeCompId={setActiveEuroViewId}
                    onPlayUclMatch={(fix) => handleInitiatePlayMatch(fix)}
                    onQuickSimUclRound={(cid) => finalizeEuroRound(cid, null, 0, 0, [], null)}
                    onInspectPlayer={setInspectedPlayer}
                  />
                ) : compMode === 'leagues' ? (
                  <LeagueView career={career} onInspectPlayer={setInspectedPlayer} />
                ) : compMode === 'cup' ? (
                  <NationalCupView
                    career={career}
                    onPlayCupMatch={(fix) => handleInitiatePlayMatch(fix)}
                    onQuickSimCupRound={(lid) => finalizeCupRound(lid, null, 0, 0, [], null)}
                    onInspectPlayer={setInspectedPlayer}
                  />
                ) : (
                  <TrophiesView
                    career={career}
                    onOpenCompetition={(mode, euroComp) => {
                      if (euroComp) setActiveEuroViewId(euroComp);
                      setCompMode(mode);
                    }}
                    onInspectPlayer={setInspectedPlayer}
                    initialSubTab={trophyInitialSubTab}
                  />
                )}
              </div>
            )}
            {activeTab === 'calendar' && (
              <CalendarView
                career={career}
                nextLeagueFixture={nextUserFixture}
                nextUclFixture={nextUserUclFixture}
                nextCupFixture={nextUserCupFixture}
                scheduledMatch={scheduledMatch}
                onPlayFixture={(fix) => handleInitiatePlayMatch(fix)}
              />
            )}
            {activeTab === 'news' && (
              <NewsView
                career={career}
                onInspectPlayer={setInspectedPlayer}
                onClearNews={handleClearNews}
                onOpenAwards={() => {
                  setTrophyInitialSubTab('individual');
                  setCompMode('trophies');
                  setActiveTab('competitions');
                }}
              />
            )}
            {activeTab === 'market' && (
              <TransferMarketView
                career={career}
                onBuyPlayer={handleBuyPlayer}
                onSellPlayer={handleSellPlayer}
                onAcceptOffer={handleAcceptOffer}
                onRejectOffer={handleRejectOffer}
                onInspectPlayer={setInspectedPlayer}
              />
            )}
          </>
        )}
      </main>

      {/* Fixed Bottom Navigation Bar on Mobile Phones (hidden during 2D live matches) */}
      {!playingMatchId && (
        <nav
          aria-label="Navegación principal móvil"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B1117]/95 backdrop-blur-md border-t border-white/10 pb-safe"
        >
          <div className="grid grid-cols-7 h-15">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badgeCount =
                item.id === 'news'
                  ? unreadNewsCount
                  : item.id === 'market'
                  ? pendingOffersCount
                  : 0;
              return (
                <button
                  key={item.id}
                  onClick={() => openNavTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 px-0.5 transition-colors cursor-pointer touch-manipulation ${
                    isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isActive && (
                    <span className="absolute top-0 w-6 h-0.5 rounded-full bg-emerald-400" />
                  )}
                  <div className="relative">
                    <Icon className="w-4 h-4" />
                    {badgeCount > 0 && (
                      <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-mono-num font-bold flex items-center justify-center leading-none">
                        {badgeCount > 9 ? '9+' : badgeCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium leading-none truncate max-w-full">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Post-Simulation Result Modal (keeps simulated result visible until dismissed) */}
      <SimulationResultModal
        summary={simSummary}
        clubs={career.clubs}
        players={career.players}
        userClubId={career.userClubId}
        onClose={() => setSimSummary(null)}
      />

      {/* Google Account & Cloud Sync Modal */}
      <AccountModal
        isOpen={accountOpen}
        user={user}
        authLoading={authLoading}
        syncStatus={syncStatus}
        isSyncing={isSyncing}
        managerName={career.managerName}
        hasActiveCareer
        onUpdateManagerName={handleUpdateManagerName}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
        onSaveCloud={handleSaveCloudManual}
        onLoadCloud={handleLoadCloudManual}
        onClose={() => setAccountOpen(false)}
      />

      {/* Global Player Dossier Modal */}
      <PlayerDetailModal
        player={inspectedPlayer}
        club={inspectedPlayer ? career.clubs[inspectedPlayer.clubId] : undefined}
        onClose={() => setInspectedPlayer(null)}
      />

      {/* Custom Player Creator Modal */}
      <CreatePlayerModal
        isOpen={createPlayerOpen}
        clubs={career.clubs}
        defaultClubId={career.userClubId}
        onCreatePlayer={handleCreatePlayer}
        onClose={() => setCreatePlayerOpen(false)}
      />
      <PressConferenceModal {...pressModalConfig} />
      <OfflineIndicator />
    </div>
  );
}
