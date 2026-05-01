"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  Play, 
  Square, 
  Loader2,
  RefreshCw,
  Target,
  AlertTriangle,
  Activity
} from "lucide-react"
import {
  getAttackerStats,
  getAttackHistory,
  getAttackerLogs,
  startAttackerAgent,
  stopAttackerAgent,
  type AttackerStats,
  type AttackHistoryItem
} from "@/lib/api"

interface AttackerAgentLiveProps {
  agentSlug: string
  onLog?: (log: { type: "info" | "success" | "error" | "warning"; message: string }) => void
}

export function AttackerAgentLive({ agentSlug, onLog }: AttackerAgentLiveProps) {
  const [stats, setStats] = useState<AttackerStats | null>(null)
  const [history, setHistory] = useState<AttackHistoryItem[]>([])
  const [loading, setLoading] = useState(false)
  const logPollingRef = useRef<NodeJS.Timeout | null>(null)
  const lastLogTimestampRef = useRef<string | null>(null)

  useEffect(() => {
    loadData()
    
    // Start polling for logs when component mounts
    startLogPolling()
    
    // Cleanup on unmount
    return () => {
      if (logPollingRef.current) {
        clearInterval(logPollingRef.current)
      }
    }
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [statsRes, historyRes] = await Promise.all([
        getAttackerStats(),
        getAttackHistory(10)
      ])
      
      setStats(statsRes)
      setHistory(historyRes.attacks || [])

      // Only log if agent is running (avoid error on initial load)
      if (statsRes.agent_running) {
        onLog?.({ type: "info", message: `Agent status: RUNNING` })
      }
    } catch (error) {
      // Silently fail on initial load - backend might not be ready yet
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  const startLogPolling = () => {
    // Poll logs every 2 seconds
    logPollingRef.current = setInterval(async () => {
      try {
        const logsRes = await getAttackerLogs(50)
        if (logsRes.ok && logsRes.logs.length > 0) {
          // Filter to only new logs (after last timestamp)
          const newLogs = lastLogTimestampRef.current 
            ? logsRes.logs.filter(log => log.timestamp > lastLogTimestampRef.current!)
            : logsRes.logs
          
          // Send new logs to parent component for display
          newLogs.forEach(log => {
            const logType = log.level === 'ERROR' ? 'error' : 
                           log.level === 'WARNING' ? 'warning' : 
                           log.level === 'INFO' ? 'info' : 'info'
            onLog?.({ type: logType, message: log.message })
          })
          
          // Update last timestamp
          if (logsRes.logs.length > 0) {
            lastLogTimestampRef.current = logsRes.logs[logsRes.logs.length - 1].timestamp
          }
        }
      } catch (error) {
        // Silently fail - don't spam errors
        console.error('Failed to fetch logs:', error)
      }
    }, 2000)
  }

  const handleInjectAttack = async () => {
    // Removed - agent is fully autonomous
  }

  const handleStartAgent = async () => {
    onLog?.({ type: "info", message: "Starting continuous adversarial agent..." })
    try {
      const result = await startAttackerAgent(60, 50)  // Changed from 600 to 60 seconds for testing
      if (result.ok) {
        onLog?.({ type: "success", message: "Adversarial agent started successfully" })
        loadData()
      } else {
        onLog?.({ type: "error", message: `Failed to start agent: ${result.error}` })
      }
    } catch (error) {
      onLog?.({ type: "error", message: `Start agent error: ${error instanceof Error ? error.message : 'Unknown error'}` })
    }
  }

  const handleStopAgent = async () => {
    onLog?.({ type: "info", message: "Stopping adversarial agent..." })
    try {
      const result = await stopAttackerAgent()
      if (result.ok) {
        onLog?.({ type: "success", message: "Adversarial agent stopped" })
        loadData()
      } else {
        onLog?.({ type: "error", message: `Failed to stop agent: ${result.error}` })
      }
    } catch (error) {
      onLog?.({ type: "error", message: `Stop agent error: ${error instanceof Error ? error.message : 'Unknown error'}` })
    }
  }

  return (
    <div className="space-y-4">
      {/* LLM-Powered Agent Control */}
      <Card>
        <CardHeader className="border-b border-border p-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              LLM-Powered Autonomous Agent
            </span>
            <Activity className="h-4 w-4 text-blue-500" />
          </div>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <div className="flex gap-2 pt-2">
            <Button
              onClick={handleStartAgent}
              disabled={stats?.agent_running}
              className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700"
              size="sm"
            >
              <Play className="h-4 w-4" />Start Agent
            </Button>
            <Button
              onClick={handleStopAgent}
              disabled={!stats?.agent_running}
              variant="destructive"
              className="flex-1 gap-2"
              size="sm"
            >
              <Square className="h-4 w-4" />Stop Agent
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent History */}
      <Card>
        <CardHeader className="border-b border-border p-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Recent Attacks ({history.length})
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {history.length === 0 ? (
            <p className="text-center text-xs text-muted-foreground py-4">No attacks injected yet</p>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 5).map((attack, idx) => (
                <div key={idx} className="rounded border border-border bg-muted/30 p-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-medium">{attack.attack_name}</span>
                    <span className={`rounded border px-1 py-0.5 font-mono text-[9px] font-bold uppercase ${
                      attack.severity === 'high' ? 'border-red-500/30 bg-red-500/10 text-red-600' :
                      attack.severity === 'medium' ? 'border-amber-500/30 bg-amber-500/10 text-amber-600' :
                      'border-blue-500/30 bg-blue-500/10 text-blue-600'
                    }`}>
                      {attack.severity}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                    <span>User: <span className="font-mono text-foreground">{attack.user_id}</span></span>
                    <span>Events: <span className="font-mono text-foreground">{attack.event_count}</span></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
