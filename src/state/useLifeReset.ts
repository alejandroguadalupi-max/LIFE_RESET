import { useEffect, useMemo, useReducer, useState } from 'react'
import { todayKey, toKey } from '../lib/date'
import { createInitialData, reducer, rollover } from '../lib/logic'
import { localStorageAdapter, type StorageAdapter } from '../lib/storage'
import type { AppData, AreaId, DateKey, DiaryLock, Habit, LifeEvent, LifeGoal, Mood, SavingsGoal, Settings, Task, Transaction, Wish } from '../lib/types'

function init(adapter: StorageAdapter): AppData {
  const today = todayKey()
  return rollover(adapter.load() ?? createInitialData(today), today)
}

export function useLifeReset(adapter: StorageAdapter = localStorageAdapter) {
  const [data, dispatch] = useReducer(reducer, adapter, init)
  const [now, setNow] = useState(() => new Date())
  const today = toKey(now)

  // Guardado automático en cada cambio.
  useEffect(() => adapter.save(data), [adapter, data])

  // Sincroniza entre pestañas abiertas.
  useEffect(() => adapter.subscribe((d) => dispatch({ type: 'REPLACE', data: d, today: todayKey() })), [adapter])

  // Reloj: detecta el cambio de día aunque la app se quede abierta o vuelva del segundo plano.
  useEffect(() => {
    const tick = () => setNow(new Date())
    const id = window.setInterval(tick, 30_000)
    const onVisible = () => !document.hidden && tick()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', tick)
    }
  }, [])

  useEffect(() => {
    if (data.lastDay !== today) dispatch({ type: 'ROLLOVER', today })
  }, [today, data.lastDay])

  // Cada día que abres la app cuenta para tu racha.
  useEffect(() => {
    dispatch({ type: 'VISIT', today })
  }, [today])

  const actions = useMemo(() => {
    const t = todayKey
    return {
      finishOnboarding: (name: string) => dispatch({ type: 'FINISH_ONBOARDING', name }),
      updateSettings: (patch: Partial<Settings>) => dispatch({ type: 'UPDATE_SETTINGS', patch }),

      addHabit: (name: string, emoji: string, days: number[]) => dispatch({ type: 'ADD_HABIT', name, emoji, days, today: t() }),
      updateHabit: (id: string, patch: Partial<Pick<Habit, 'name' | 'emoji' | 'days'>>) => dispatch({ type: 'UPDATE_HABIT', id, patch }),
      deleteHabit: (id: string) => dispatch({ type: 'DELETE_HABIT', id }),
      toggleHabit: (id: string, day?: DateKey) => dispatch({ type: 'TOGGLE_HABIT', id, day: day ?? t(), today: t() }),

      addTask: (text: string, important = false) => dispatch({ type: 'ADD_TASK', text, important }),
      editTask: (id: string, text: string) => dispatch({ type: 'EDIT_TASK', id, text }),
      toggleImportant: (id: string) => dispatch({ type: 'TOGGLE_IMPORTANT', id }),
      deleteTask: (id: string) => dispatch({ type: 'DELETE_TASK', id }),
      restoreTask: (task: Task, index: number) => dispatch({ type: 'RESTORE_TASK', task, index }),
      toggleTask: (id: string) => dispatch({ type: 'TOGGLE_TASK', id, today: t() }),

      addGoal: (text: string) => dispatch({ type: 'ADD_GOAL', text }),
      editGoal: (id: string, text: string) => dispatch({ type: 'EDIT_GOAL', id, text }),
      deleteGoal: (id: string) => dispatch({ type: 'DELETE_GOAL', id }),
      toggleGoal: (id: string) => dispatch({ type: 'TOGGLE_GOAL', id, today: t() }),

      addLifeGoal: (title: string, area: AreaId, deadline: DateKey | undefined, steps: string[], why?: string) =>
        dispatch({ type: 'ADD_LIFE_GOAL', title, area, deadline, steps, why, today: t() }),
      updateLifeGoal: (id: string, patch: Partial<Pick<LifeGoal, 'title' | 'area' | 'deadline' | 'why'>>) => dispatch({ type: 'UPDATE_LIFE_GOAL', id, patch }),
      addGoalNote: (goalId: string, text: string) => dispatch({ type: 'ADD_GOAL_NOTE', goalId, text, today: t() }),
      deleteGoalNote: (goalId: string, noteId: string) => dispatch({ type: 'DELETE_GOAL_NOTE', goalId, noteId }),
      deleteLifeGoal: (id: string) => dispatch({ type: 'DELETE_LIFE_GOAL', id }),
      toggleLifeGoal: (id: string) => dispatch({ type: 'TOGGLE_LIFE_GOAL', id, today: t() }),
      addStep: (goalId: string, text: string) => dispatch({ type: 'ADD_STEP', goalId, text }),
      toggleStep: (goalId: string, stepId: string) => dispatch({ type: 'TOGGLE_STEP', goalId, stepId, today: t() }),
      deleteStep: (goalId: string, stepId: string) => dispatch({ type: 'DELETE_STEP', goalId, stepId }),

      setMood: (mood: Mood, day?: DateKey) => dispatch({ type: 'SET_MOOD', mood, day: day ?? t(), today: t() }),
      setJournal: (day: DateKey, patch: { gratitude?: string[]; note?: string; title?: string }) => dispatch({ type: 'SET_JOURNAL', day, ...patch, today: t() }),
      setWater: (value: number) => dispatch({ type: 'SET_WATER', day: t(), value, today: t() }),
      addFocus: (minutes: number) => dispatch({ type: 'ADD_FOCUS', minutes, today: t() }),

      addTx: (tx: Omit<Transaction, 'id'>) => dispatch({ type: 'ADD_TX', tx, today: t() }),
      updateTx: (id: string, patch: Partial<Omit<Transaction, 'id'>>) => dispatch({ type: 'UPDATE_TX', id, patch }),
      deleteTx: (id: string) => dispatch({ type: 'DELETE_TX', id }),
      restoreTx: (tx: Transaction, index: number) => dispatch({ type: 'RESTORE_TX', tx, index }),
      addSaving: (name: string, emoji: string, target: number) => dispatch({ type: 'ADD_SAVING', name, emoji, target }),
      updateSaving: (id: string, patch: Partial<Pick<SavingsGoal, 'name' | 'emoji' | 'target'>>) => dispatch({ type: 'UPDATE_SAVING', id, patch }),
      deleteSaving: (id: string) => dispatch({ type: 'DELETE_SAVING', id }),
      depositSaving: (id: string, amount: number) => dispatch({ type: 'DEPOSIT_SAVING', id, amount, today: t() }),

      addIntention: (text: string) => dispatch({ type: 'ADD_INTENTION', text, today: t() }),
      toggleIntention: (id: string) => dispatch({ type: 'TOGGLE_INTENTION', id, today: t() }),
      deleteIntention: (id: string) => dispatch({ type: 'DELETE_INTENTION', id, today: t() }),
      addEvent: (event: Omit<LifeEvent, 'id'> & { id?: string }) => dispatch({ type: 'ADD_EVENT', event }),
      updateEvent: (id: string, patch: Partial<Omit<LifeEvent, 'id'>>) => dispatch({ type: 'UPDATE_EVENT', id, patch }),
      deleteEvent: (id: string) => dispatch({ type: 'DELETE_EVENT', id }),
      setSleep: (hours: number | null, day?: DateKey) => dispatch({ type: 'SET_SLEEP', hours, day: day ?? t(), today: t() }),
      addMindful: (minutes: number) => dispatch({ type: 'ADD_MINDFUL', minutes, today: t() }),
      markBadges: (ids: string[]) => dispatch({ type: 'MARK_BADGES', ids }),
      addPhoto: (day: DateKey, photo: string) => dispatch({ type: 'ADD_PHOTO', day, photo, today: t() }),
      removePhoto: (day: DateKey, photo: string) => dispatch({ type: 'REMOVE_PHOTO', day, photo, today: t() }),
      setCover: (day: DateKey, photo: string) => dispatch({ type: 'SET_COVER', day, photo, today: t() }),
      toggleNoSpend: (day?: DateKey) => dispatch({ type: 'TOGGLE_NO_SPEND', day: day ?? t(), today: t() }),
      addWish: (name: string, emoji: string, price: number, waitDays: number) => dispatch({ type: 'ADD_WISH', name, emoji, price, waitDays, today: t() }),
      decideWish: (id: string, status: Wish['status']) => dispatch({ type: 'DECIDE_WISH', id, status, today: t() }),
      deleteWish: (id: string) => dispatch({ type: 'DELETE_WISH', id }),
      setSocial: (minutes: number | null, day?: DateKey) => dispatch({ type: 'SET_SOCIAL', day: day ?? t(), minutes, today: t() }),
      addUrge: () => dispatch({ type: 'ADD_URGE', today: t() }),
      readStory: (id: string) => dispatch({ type: 'READ_STORY', id, today: t() }),
      toggleMission: (id: string) => dispatch({ type: 'TOGGLE_MISSION', id, today: t() }),
      setDiaryLock: (lock: DiaryLock | null) => dispatch({ type: 'SET_DIARY_LOCK', lock }),

      replace: (d: AppData) => dispatch({ type: 'REPLACE', data: d, today: t() }),
      resetAll: () => {
        adapter.clear()
        dispatch({ type: 'REPLACE', data: createInitialData(t()), today: t() })
      },
    }
  }, [adapter])

  return { data, now, today, actions }
}

export type Actions = ReturnType<typeof useLifeReset>['actions']
