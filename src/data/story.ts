// 스토리 이벤트(라이벌·악의 조직 등)에서 싸우는 트레이너와 보상. 데이터는 scripts/build-story.mjs 로 생성
// 이벤트 목록·조건·글은 contents.ts 의 quest
import type { ContentQuest } from './contents'
import { dexData } from './dex'
import { machineOfMove } from './gymRewards'
import type { LeagueTrainer } from './league'
import STORY_JSON from './story.json'

const STORY = STORY_JSON as Record<string, Record<string, LeagueTrainer[]>>

/** 이벤트에서 싸우는 순서대로 트레이너 (id = ContentQuest.id) */
export const storyTrainers = (regionKey: string, id: string): LeagueTrainer[] | undefined => STORY[regionKey]?.[id]

/** 내 스타팅의 타입 → 라이벌 엔트리 번호 (엔트리는 [물, 풀, 불꽃] 순서. 라이벌은 내 스타팅에게 유리한 타입을 고름) */
export const RIVAL_VARIANT: Record<string, number> = { fire: 0, water: 1, grass: 2 }

/** 이벤트를 처음 해결했을 때 받는 [아이템, 개수] (이 게임에 없는 기술머신은 뺌) */
export const questRewards = (q: Pick<ContentQuest, 'reward'>): [string, number][] =>
  (q.reward ?? []).flatMap(([id, n]): [string, number][] => {
    const item = id.startsWith('move:') ? machineOfMove(id.slice(5)) : id
    return item && dexData.value?.items[item] ? [[item, n]] : []
  })
