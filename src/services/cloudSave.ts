import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { CareerState, Club, Fixture, LiveMatchSnapshot, Player } from '../types/football';

const SAVE_ID = 'main';
const CLUB_CHUNK_SIZE = 90;
const PLAYER_CHUNK_SIZE = 240;
const FIXTURE_CHUNK_SIZE = 280;

function stripUndefined<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string | null;
  managerName?: string;
}

export async function upsertUserProfile(managerName?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const payload: Record<string, unknown> = {
    uid: user.uid,
    displayName: (user.displayName || 'Entrenador').slice(0, 120),
    email: user.email.slice(0, 200),
    photoURL: user.photoURL ? user.photoURL.slice(0, 500) : null,
    updatedAt: serverTimestamp(),
  };
  if (managerName && managerName.trim()) {
    payload.managerName = managerName.trim().slice(0, 80);
  }
  try {
    await setDoc(ref, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCareerToCloud(career: CareerState): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;

  const uid = user.uid;
  const savePath = `users/${uid}/saves/${SAVE_ID}`;

  const clubsList = Object.values(career.clubs);
  const playersList = Object.values(career.players);
  const fixturesList = career.fixtures;

  const clubChunks = chunkArray(clubsList, CLUB_CHUNK_SIZE);
  const playerChunks = chunkArray(playersList, PLAYER_CHUNK_SIZE);
  const fixtureChunks = chunkArray(fixturesList, FIXTURE_CHUNK_SIZE);

  const chunkDocs: { id: string; kind: 'clubs' | 'players' | 'fixtures'; index: number; items: unknown[] }[] = [];
  clubChunks.forEach((items, index) => chunkDocs.push({ id: `clubs_${index}`, kind: 'clubs', index, items }));
  playerChunks.forEach((items, index) => chunkDocs.push({ id: `players_${index}`, kind: 'players', index, items }));
  fixtureChunks.forEach((items, index) => chunkDocs.push({ id: `fixtures_${index}`, kind: 'fixtures', index, items }));

  const safeManagerName = (career.managerName || user.displayName || 'Míster').trim().slice(0, 80);

  const savePayload = stripUndefined({
    ownerId: uid,
    managerName: safeManagerName,
    userClubId: career.userClubId,
    activeLeagueId: career.activeLeagueId,
    season: career.season,
    seasonLabel: (career.seasonLabel || '2026/27').slice(0, 24),
    currentMatchday: career.currentMatchday,
    totalMatchdays: career.totalMatchdays,
    trainingFocus: career.trainingFocus,
    trainedThisWeek: career.trainedThisWeek,
    unreadNewsCount: Math.min(1000, career.unreadNewsCount ?? 0),
    leagues: (career.leagues ?? []).slice(0, 20),
    ucl: career.ucl,
    uel: career.uel ?? null,
    uecl: career.uecl ?? null,
    cups: career.cups ?? {},
    trophyCabinet: (career.trophyCabinet ?? []).slice(0, 100),
    awardHistory: (career.awardHistory ?? []).slice(0, 150),
    pendingBallonDor: career.pendingBallonDor ?? null,
    incomingOffers: (career.incomingOffers ?? []).slice(0, 30),
    managerOffers: (career.managerOffers ?? []).slice(0, 20),
    managerProfile: career.managerProfile ?? {
      name: safeManagerName,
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
    },
    news: (career.news ?? []).slice(0, 40),
    liveMatch: career.liveMatch ?? null,
    chunkCount: chunkDocs.length,
    updatedAt: serverTimestamp(),
  });

  // Remove null uel/uecl if not defined so optional rule checks are crisp
  if (savePayload.uel === null) delete (savePayload as Record<string, unknown>).uel;
  if (savePayload.uecl === null) delete (savePayload as Record<string, unknown>).uecl;

  try {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', uid);
    batch.set(
      userRef,
      {
        uid,
        displayName: (user.displayName || 'Entrenador').slice(0, 120),
        email: (user.email || 'coach@franftbl.app').slice(0, 200),
        photoURL: user.photoURL ? user.photoURL.slice(0, 500) : null,
        managerName: safeManagerName,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const saveRef = doc(db, 'users', uid, 'saves', SAVE_ID);
    batch.set(saveRef, savePayload);

    for (const chunk of chunkDocs) {
      const chunkRef = doc(db, 'users', uid, 'saves', SAVE_ID, 'chunks', chunk.id);
      batch.set(chunkRef, {
        ownerId: uid,
        kind: chunk.kind,
        index: chunk.index,
        items: stripUndefined(chunk.items),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, savePath);
  }
}

export async function saveLiveMatchSnapshotToCloud(liveMatch: LiveMatchSnapshot | null): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const savePath = `users/${user.uid}/saves/${SAVE_ID}`;
  const saveRef = doc(db, 'users', user.uid, 'saves', SAVE_ID);
  try {
    await updateDoc(saveRef, {
      liveMatch: liveMatch ? stripUndefined(liveMatch) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // If parent save hasn't been written yet, caller will sync full career
    if (error instanceof Error && error.message.includes('No document to update')) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, savePath);
  }
}

export async function loadCareerFromCloud(): Promise<CareerState | null> {
  const user = auth.currentUser;
  if (!user) return null;

  const uid = user.uid;
  const savePath = `users/${uid}/saves/${SAVE_ID}`;

  let saveData: Record<string, unknown> | null = null;
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (!userSnap.exists()) return null;

    const saveSnap = await getDoc(doc(db, 'users', uid, 'saves', SAVE_ID));
    if (!saveSnap.exists()) return null;
    saveData = saveSnap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }

  if (!saveData) return null;

  const chunksPath = `users/${uid}/saves/${SAVE_ID}/chunks`;
  const clubs: Record<string, Club> = {};
  const players: Record<string, Player> = {};
  const fixturesByIndex: { index: number; items: Fixture[] }[] = [];

  try {
    const q = query(
      collection(db, 'users', uid, 'saves', SAVE_ID, 'chunks'),
      where('ownerId', '==', uid),
      limit(80)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data() as {
        kind: 'clubs' | 'players' | 'fixtures';
        index: number;
        items: unknown[];
      };
      if (d.kind === 'clubs') {
        (d.items as Club[]).forEach((c) => {
          clubs[c.id] = c;
        });
      } else if (d.kind === 'players') {
        (d.items as Player[]).forEach((p) => {
          players[p.id] = p;
        });
      } else if (d.kind === 'fixtures') {
        fixturesByIndex.push({ index: d.index, items: d.items as Fixture[] });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chunksPath);
  }

  fixturesByIndex.sort((a, b) => a.index - b.index);
  const fixtures = fixturesByIndex.flatMap((c) => c.items);

  if (Object.keys(clubs).length === 0 || Object.keys(players).length === 0) {
    return null;
  }

  return {
    userClubId: saveData.userClubId as string,
    activeLeagueId: saveData.activeLeagueId as string,
    managerName: (saveData.managerName as string) || user.displayName || 'Míster',
    managerProfile: saveData.managerProfile as CareerState['managerProfile'],
    managerOffers: (saveData.managerOffers as CareerState['managerOffers']) ?? [],
    season: (saveData.season as number) ?? 1,
    seasonLabel: (saveData.seasonLabel as string) ?? '2026/27',
    currentMatchday: (saveData.currentMatchday as number) ?? 1,
    totalMatchdays: (saveData.totalMatchdays as number) ?? 38,
    leagues: (saveData.leagues as CareerState['leagues']) ?? [],
    clubs,
    players,
    fixtures,
    ucl: saveData.ucl as CareerState['ucl'],
    uel: saveData.uel as CareerState['uel'],
    uecl: saveData.uecl as CareerState['uecl'],
    cups: (saveData.cups as CareerState['cups']) ?? {},
    trophyCabinet: (saveData.trophyCabinet as CareerState['trophyCabinet']) ?? [],
    awardHistory: (saveData.awardHistory as CareerState['awardHistory']) ?? [],
    pendingBallonDor: (saveData.pendingBallonDor as CareerState['pendingBallonDor']) ?? null,
    incomingOffers: (saveData.incomingOffers as CareerState['incomingOffers']) ?? [],
    unreadNewsCount: (saveData.unreadNewsCount as number) ?? 0,
    trainingFocus: (saveData.trainingFocus as CareerState['trainingFocus']) ?? 'equilibrado',
    trainedThisWeek: Boolean(saveData.trainedThisWeek),
    news: (saveData.news as CareerState['news']) ?? [],
    liveMatch: (saveData.liveMatch as LiveMatchSnapshot | null) ?? null,
  };
}
