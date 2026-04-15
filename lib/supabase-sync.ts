"use client"

import { createClient } from '@/lib/supabase/client'
import type { DailyRecord, OngoingTask, Folder, Settings } from './types'

// Supabase sync utilities for cloud persistence
export const supabaseSync = {
  // Check if user is authenticated
  async isAuthenticated(): Promise<boolean> {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return !!user
  },

  // Get current user ID
  async getUserId(): Promise<string | null> {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return user?.id ?? null
  },

  // Sync daily records to Supabase
  async syncDailyRecords(records: Record<string, DailyRecord>): Promise<void> {
    const supabase = createClient()
    const userId = await this.getUserId()
    if (!userId) return

    const recordsToSync = Object.entries(records).map(([date, record]) => ({
      user_id: userId,
      date,
      tasks: record.tasks,
      completion_percentage: record.completionPercentage,
      updated_at: new Date().toISOString()
    }))

    for (const record of recordsToSync) {
      await supabase
        .from('daily_records')
        .upsert(record, { onConflict: 'user_id,date' })
    }
  },

  // Fetch daily records from Supabase
  async fetchDailyRecords(): Promise<Record<string, DailyRecord>> {
    const supabase = createClient()
    const userId = await this.getUserId()
    if (!userId) return {}

    const { data, error } = await supabase
      .from('daily_records')
      .select('*')
      .eq('user_id', userId)

    if (error || !data) return {}

    const records: Record<string, DailyRecord> = {}
    for (const row of data) {
      records[row.date] = {
        date: row.date,
        tasks: row.tasks || [],
        completionPercentage: row.completion_percentage || 0,
        folderId: row.folder_id
      }
    }
    return records
  },

  // Sync ongoing tasks to Supabase
  async syncOngoingTasks(tasks: OngoingTask[]): Promise<void> {
    const supabase = createClient()
    const userId = await this.getUserId()
    if (!userId) return

    // Delete all existing tasks for user and re-insert
    await supabase
      .from('ongoing_tasks')
      .delete()
      .eq('user_id', userId)

    const tasksToSync = tasks.map(task => ({
      id: task.id,
      user_id: userId,
      title: task.title,
      description: task.description,
      target_value: task.targetValue,
      current_value: task.currentValue,
      unit: task.unit,
      start_date: task.startDate,
      end_date: task.endDate,
      is_completed: task.isCompleted,
      folder_id: task.folderId,
      updated_at: new Date().toISOString()
    }))

    if (tasksToSync.length > 0) {
      await supabase
        .from('ongoing_tasks')
        .insert(tasksToSync)
    }
  },

  // Fetch ongoing tasks from Supabase
  async fetchOngoingTasks(): Promise<OngoingTask[]> {
    const supabase = createClient()
    const userId = await this.getUserId()
    if (!userId) return []

    const { data, error } = await supabase
      .from('ongoing_tasks')
      .select('*')
      .eq('user_id', userId)

    if (error || !data) return []

    return data.map(row => ({
      id: row.id,
      title: row.title,
      description: row.description || '',
      targetValue: row.target_value,
      currentValue: row.current_value,
      unit: row.unit,
      startDate: row.start_date,
      endDate: row.end_date,
      isCompleted: row.is_completed,
      folderId: row.folder_id
    }))
  },

  // Sync folders to Supabase
  async syncFolders(folders: Folder[]): Promise<void> {
    const supabase = createClient()
    const userId = await this.getUserId()
    if (!userId) return

    await supabase
      .from('folders')
      .delete()
      .eq('user_id', userId)

    const foldersToSync = folders.map(folder => ({
      id: folder.id,
      user_id: userId,
      name: folder.name,
      color: folder.color,
      icon: folder.icon,
      parent_id: folder.parentId,
      updated_at: new Date().toISOString()
    }))

    if (foldersToSync.length > 0) {
      await supabase
        .from('folders')
        .insert(foldersToSync)
    }
  },

  // Fetch folders from Supabase
  async fetchFolders(): Promise<Folder[]> {
    const supabase = createClient()
    const userId = await this.getUserId()
    if (!userId) return []

    const { data, error } = await supabase
      .from('folders')
      .select('*')
      .eq('user_id', userId)

    if (error || !data) return []

    return data.map(row => ({
      id: row.id,
      name: row.name,
      color: row.color,
      icon: row.icon,
      parentId: row.parent_id
    }))
  },

  // Sync settings to Supabase (via profile)
  async syncSettings(settings: Settings, coinBalance: number): Promise<void> {
    const supabase = createClient()
    const userId = await this.getUserId()
    if (!userId) return

    await supabase
      .from('profiles')
      .upsert({
        id: userId,
        settings,
        coin_balance: coinBalance,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' })
  },

  // Fetch settings from Supabase
  async fetchSettings(): Promise<{ settings: Settings | null; coinBalance: number }> {
    const supabase = createClient()
    const userId = await this.getUserId()
    if (!userId) return { settings: null, coinBalance: 0 }

    const { data, error } = await supabase
      .from('profiles')
      .select('settings, coin_balance')
      .eq('id', userId)
      .single()

    if (error || !data) return { settings: null, coinBalance: 0 }

    return {
      settings: data.settings as Settings | null,
      coinBalance: data.coin_balance || 0
    }
  },

  // Full sync - push local data to cloud
  async pushToCloud(state: {
    dailyRecords: Record<string, DailyRecord>
    ongoingTasks: OngoingTask[]
    folders: Folder[]
    settings: Settings
    coinBalance: number
  }): Promise<boolean> {
    try {
      const isAuth = await this.isAuthenticated()
      if (!isAuth) return false

      await Promise.all([
        this.syncDailyRecords(state.dailyRecords),
        this.syncOngoingTasks(state.ongoingTasks),
        this.syncFolders(state.folders),
        this.syncSettings(state.settings, state.coinBalance)
      ])

      return true
    } catch (error) {
      console.error('Failed to push to cloud:', error)
      return false
    }
  },

  // Full sync - pull cloud data to local
  async pullFromCloud(): Promise<{
    dailyRecords: Record<string, DailyRecord>
    ongoingTasks: OngoingTask[]
    folders: Folder[]
    settings: Settings | null
    coinBalance: number
  } | null> {
    try {
      const isAuth = await this.isAuthenticated()
      if (!isAuth) return null

      const [dailyRecords, ongoingTasks, folders, { settings, coinBalance }] = await Promise.all([
        this.fetchDailyRecords(),
        this.fetchOngoingTasks(),
        this.fetchFolders(),
        this.fetchSettings()
      ])

      return { dailyRecords, ongoingTasks, folders, settings, coinBalance }
    } catch (error) {
      console.error('Failed to pull from cloud:', error)
      return null
    }
  }
}
