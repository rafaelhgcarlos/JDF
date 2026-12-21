import type { BannerFields } from './banner-model'

type History = {
  past: BannerFields[]
  current: BannerFields
  future: BannerFields[]
  group: keyof BannerFields | null
}

export type BannerHistoryAction =
  | { type: 'change'; patch: Partial<BannerFields>; group?: keyof BannerFields }
  | { type: 'finish' | 'undo' | 'redo' }

export function createBannerHistory(fields: BannerFields): History {
  return { past: [], current: fields, future: [], group: null }
}

export function bannerHistoryReducer(history: History, action: BannerHistoryAction): History {
  switch (action.type) {
    case 'change': {
      const current = { ...history.current, ...action.patch }
      if (JSON.stringify(current) === JSON.stringify(history.current)) return history
      const grouped = action.group !== undefined && action.group === history.group
      return {
        past: grouped ? history.past : [...history.past, history.current].slice(-50),
        current, future: [], group: action.group ?? null,
      }
    }
    case 'finish':
      return history.group === null ? history : { ...history, group: null }
    case 'undo': {
      const previous = history.past.at(-1)
      return previous ? { past: history.past.slice(0, -1), current: previous, future: [history.current, ...history.future], group: null } : history
    }
    case 'redo': {
      const next = history.future[0]
      return next ? { past: [...history.past, history.current], current: next, future: history.future.slice(1), group: null } : history
    }
  }
}
