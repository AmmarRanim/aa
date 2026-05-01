"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { PipelineVisualization } from "@/components/dashboard/pipeline-visualization"
import { StatsCards } from "@/components/dashboard/stats-cards"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Play, Loader2 } from "lucide-react"
import { getSampleBehaviorSessions, scoreBehaviorSession, analyzeEvent, pipelineCollectData } from "@/lib/api"
import type { SessionInput, BehaviorAnomalyResult, DecisionOutput } from "@/lib/api"
import { RefreshCw } from "lucide-react"
import type { AgentStatus } from "@/lib/mock-data"

export default function HomePage() {
  const [pipelineRunning, setPipelineRunning] = useState(false)
  const [pipelineResult, setPipelineResult] = useState<{
    session: SessionInput
    behaviorResult: BehaviorAnomalyResult
    riskResult?: DecisionOutput
  } | null>(null)
  
  // Session selection state
  const [sessions, setSessions] = useState<SessionInput[]>([])
  const [selectedSessionIdx, setSelectedSessionIdx] = useState(0)
  const [loadingSessions, setLoadingSessions] = useState(false)
  const [flaggedOnly, setFlaggedOnly] = useState(false)
  
  // Pipeline mode: 'real' or 'test'
  const [pipelineMode, setPipelineMode] = useState<'real' | 'test'>('test')
  
  // Agent status tracking
  const [agentStatuses, setAgentStatuses] = useState<Record<string, AgentStatus>>({
    'data-agent': 'idle',
    'behavior-agent': 'idle',
    'risk-behavior-agent': 'idle',
    'response-agent': 'idle',
    'reporting-agent': 'idle'
  })

  // Helper function to build session labels
  const sessionLabel = (s: SessionInput, i: number): string => {
    const signals: string[] = []
    if (s.visited_exfil_domain) signals.push("exfil")
    if (s.usb_connected) signals.push("USB")
    if (s.has_ext_email) signals.push("ext-email")
    if (s.is_outside_hours) signals.push("after-hours")
    if (s.visited_jobsearch_domain) signals.push("job-search")
    const tag = signals.length ? `[${signals.join(",")}]` : "[normal]"
    return `#${i + 1} ${s.user_id} · ${s.session_start?.slice(0, 10) ?? ""} ${tag}`
  }

  // Load sessions function
  const loadSessions = async (flagged: boolean) => {
    setLoadingSessions(true)
    try {
      const res = await getSampleBehaviorSessions(30, flagged)
      setSessions(res.sessions)
      setSelectedSessionIdx(0)
      setPipelineResult(null)
    } catch (error) {
      console.error("Failed to load sessions:", error)
      alert(`Failed to load sessions: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setLoadingSessions(false)
    }
  }

  // Load sessions on component mount
  useEffect(() => {
    loadSessions(false)
  }, [])

  const handleToggleFlagged = () => {
    const next = !flaggedOnly
    setFlaggedOnly(next)
    loadSessions(next)
  }

  // Helper function to check if LLM detected a threat
  const checkLLMThreatDetection = (behaviorResult: BehaviorAnomalyResult): boolean => {
    const analystNote = behaviorResult.detection_agent_analysis.analyst_note.toLowerCase()
    const threatKeywords = [
      'threat', 'suspicious', 'malicious', 'attack', 'breach', 'compromise',
      'exfiltration', 'infiltration', 'unauthorized', 'anomalous behavior',
      'security risk', 'potential threat', 'concerning', 'unusual activity'
    ]
    return threatKeywords.some(keyword => analystNote.includes(keyword))
  }

  const runPipelineTest = async () => {
    setPipelineRunning(true)
    setPipelineResult(null)
    
    // Reset all agents to waiting except data agent
    setAgentStatuses({
      'data-agent': 'processing',
      'behavior-agent': 'idle',
      'risk-behavior-agent': 'idle',
      'response-agent': 'idle',
      'reporting-agent': 'idle'
    })
    
    try {
      if (pipelineMode === 'real') {
        // REAL DATA MODE: Collect real data from Data Agent
        const dataResult = await pipelineCollectData([])
        
        // Data agent complete, behavior agent active
        setAgentStatuses(prev => ({
          ...prev,
          'data-agent': 'completed',
          'behavior-agent': 'processing'
        }))
        
        if (!dataResult.ok) {
          alert(`Data collection failed: ${dataResult.errors?.join(', ') || 'Unknown error'}`)
          setAgentStatuses({
            'data-agent': 'alert',
            'behavior-agent': 'idle',
            'risk-behavior-agent': 'idle',
            'response-agent': 'idle',
            'reporting-agent': 'idle'
          })
          return
        }

        // Check if behavior analysis was performed
        if (!dataResult.behavior_result || !dataResult.behavior_result.ok) {
          alert(`Behavior analysis failed: ${dataResult.behavior_result?.error || 'Unknown error'}`)
          setAgentStatuses(prev => ({
            ...prev,
            'behavior-agent': 'alert'
          }))
          return
        }

        // Get the first flagged session result (if any)
        const behaviorResults = dataResult.behavior_result.results
        const firstResult = behaviorResults.find(r => r.ok && r.anomaly_result)
        
        if (!firstResult || !firstResult.anomaly_result) {
          alert('No behavior analysis results available')
          return
        }

        const behaviorResult = firstResult.anomaly_result
        
        // Behavior agent complete, risk agent active
        setAgentStatuses(prev => ({
          ...prev,
          'behavior-agent': 'completed',
          'risk-behavior-agent': 'processing'
        }))
        
        let riskResult: DecisionOutput | undefined
        
        // If flagged by ML model OR LLM detected threat, forward to Risk Decision Agent
        const llmDetectedThreat = checkLLMThreatDetection(behaviorResult)
        const shouldForward = behaviorResult.flagged || llmDetectedThreat
        
        if (shouldForward) {
          try {
            // Map BehaviorAnomalyResult to AnomalyEvent format for Risk Agent
            const priority = behaviorResult.flagged ? 'HIGH_PRIORITY' : 'MEDIUM_PRIORITY'
            const anomalyEvent = {
              event_id: behaviorResult.event_id,
              user_id: behaviorResult.user_id,
              timestamp: behaviorResult.timestamp,
              score: behaviorResult.combined_score,
              combined_score: behaviorResult.combined_score,
              if_score: behaviorResult.if_score,
              dimension_scores: behaviorResult.dimension_scores,
              triggered_rules: behaviorResult.triggered_rules,
              confidence: behaviorResult.confidence,
              cold_start: behaviorResult.cold_start,
              simulated: behaviorResult.simulated,
              monitor: 'A',
              threat_classification: priority
            }
            
            riskResult = await analyzeEvent(anomalyEvent)
            
            // Risk agent complete
            setAgentStatuses(prev => ({
              ...prev,
              'risk-behavior-agent': 'completed'
            }))
          } catch (riskError) {
            console.warn("Risk agent analysis failed:", riskError)
            setAgentStatuses(prev => ({
              ...prev,
              'risk-behavior-agent': 'alert'
            }))
          }
        } else {
          // No risk analysis needed
          setAgentStatuses(prev => ({
            ...prev,
            'risk-behavior-agent': 'completed'
          }))
        }
        
        // Create a dummy session for display
        const dummySession: SessionInput = {
          user_id: behaviorResult.user_id,
          pc: 'collected_data',
          session_start: behaviorResult.timestamp,
          hour_of_day: new Date(behaviorResult.timestamp).getHours(),
          is_weekend: 0,
          is_outside_hours: 0,
          duration_minutes: 60,
          file_count: 0,
          max_sensitivity: 0,
          usb_connected: 0,
          usb_first_time: 0,
          email_count: 0,
          has_ext_email: 0,
          visited_exfil_domain: 0,
          visited_jobsearch_domain: 0,
          simulated: false
        }
        
        setPipelineResult({
          session: dummySession,
          behaviorResult,
          riskResult
        })
        
      } else {
        // TEST SESSION MODE: Use pre-loaded test session
        if (sessions.length === 0) {
          alert("No test sessions loaded. Please wait for sessions to load or refresh.")
          setAgentStatuses({
            'data-agent': 'idle',
            'behavior-agent': 'idle',
            'risk-behavior-agent': 'idle',
            'response-agent': 'idle',
            'reporting-agent': 'idle'
          })
          return
        }

        // Data agent complete (test mode skips data collection)
        setAgentStatuses(prev => ({
          ...prev,
          'data-agent': 'completed',
          'behavior-agent': 'processing'
        }))

        // Use the selected session
        const session = sessions[selectedSessionIdx]
        
        // Score it through Monitor A (Behavior Agent)
        const behaviorResult = await scoreBehaviorSession(session)
        
        // Behavior agent complete, risk agent active
        setAgentStatuses(prev => ({
          ...prev,
          'behavior-agent': 'completed',
          'risk-behavior-agent': 'processing'
        }))
        
        let riskResult: DecisionOutput | undefined
        
        // If flagged by ML model OR LLM detected threat, forward to Risk Decision Agent
        const llmDetectedThreat = checkLLMThreatDetection(behaviorResult)
        const shouldForward = behaviorResult.flagged || llmDetectedThreat
        
        if (shouldForward) {
          try {
            // Map BehaviorAnomalyResult to AnomalyEvent format for Risk Agent
            const priority = behaviorResult.flagged ? 'HIGH_PRIORITY' : 'MEDIUM_PRIORITY'
            const anomalyEvent = {
              event_id: behaviorResult.event_id,
              user_id: behaviorResult.user_id,
              timestamp: behaviorResult.timestamp,
              score: behaviorResult.combined_score,
              combined_score: behaviorResult.combined_score,
              if_score: behaviorResult.if_score,
              dimension_scores: behaviorResult.dimension_scores,
              triggered_rules: behaviorResult.triggered_rules,
              confidence: behaviorResult.confidence,
              cold_start: behaviorResult.cold_start,
              simulated: behaviorResult.simulated,
              monitor: 'A',
              threat_classification: priority
            }
            
            riskResult = await analyzeEvent(anomalyEvent)
            
            // Risk agent complete
            setAgentStatuses(prev => ({
              ...prev,
              'risk-behavior-agent': 'completed'
            }))
          } catch (riskError) {
            console.warn("Risk agent analysis failed:", riskError)
            setAgentStatuses(prev => ({
              ...prev,
              'risk-behavior-agent': 'alert'
            }))
          }
        } else {
          // No risk analysis needed
          setAgentStatuses(prev => ({
            ...prev,
            'risk-behavior-agent': 'completed'
          }))
        }
        
        setPipelineResult({
          session,
          behaviorResult,
          riskResult
        })
      }
      
    } catch (error) {
      console.error("Pipeline test failed:", error)
      alert(`Pipeline test failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      // Mark current agent as alert
      setAgentStatuses(prev => {
        const keys = Object.keys(prev) as Array<keyof typeof prev>
        const processingAgent = keys.find(k => prev[k] === 'processing')
        if (processingAgent) {
          return { ...prev, [processingAgent]: 'alert' }
        }
        return prev
      })
    } finally {
      setPipelineRunning(false)
    }
  }
  return (
    <div className="p-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-foreground">
              Pipeline Overview
            </h1>
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Multi-agent security monitoring system
            </p>
          </div>
          <div className="flex items-center gap-2 rounded border border-border bg-muted/50 px-2 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="font-mono text-[10px] font-medium text-emerald-600">ALL SYSTEMS OPERATIONAL</span>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="mb-4">
        <StatsCards />
      </div>

      {/* Pipeline Visualization */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="rounded border-border">
          <CardHeader className="border-b border-border p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Agent Pipeline
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                Real-time data flow visualization
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-4">
              <PipelineVisualization agentStatuses={agentStatuses} />
              
              {/* Session Selection Controls - Only show in test mode */}
              {pipelineMode === 'test' && (
                <div className="border-t border-border pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-mono text-xs font-medium uppercase tracking-wider text-foreground">
                      Test Session Selection
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleToggleFlagged}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase transition-colors ${
                          flaggedOnly
                            ? "border-amber-500/50 bg-amber-500/20 text-amber-600"
                            : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {flaggedOnly ? "Anomalous only" : "All sessions"}
                      </button>
                      <button
                        onClick={() => loadSessions(flaggedOnly)}
                        disabled={loadingSessions}
                        className="rounded border border-border bg-muted/50 p-1 text-muted-foreground hover:text-foreground disabled:opacity-50"
                        title="Reload sessions"
                      >
                        <RefreshCw className={`h-3 w-3 ${loadingSessions ? "animate-spin" : ""}`} />
                      </button>
                    </div>
                  </div>

                  {/* Session Selector */}
                  {sessions.length > 0 ? (
                    <div className="space-y-2">
                      <label className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Select Session ({sessions.length} loaded from test_sessions.parquet)
                      </label>
                      <select
                        value={selectedSessionIdx}
                        onChange={(e) => { setSelectedSessionIdx(Number(e.target.value)); setPipelineResult(null) }}
                        className="w-full rounded border border-border bg-card px-2 py-1.5 font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        {sessions.map((s, i) => (
                          <option key={i} value={i}>{sessionLabel(s, i)}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="rounded border border-border bg-muted/30 p-2 text-center font-mono text-[11px] text-muted-foreground">
                      {loadingSessions ? "Loading sessions..." : "No sessions loaded"}
                    </div>
                  )}

                  {/* Selected Session Preview */}
                  {sessions.length > 0 && sessions[selectedSessionIdx] && (
                    <div className="grid grid-cols-3 gap-1.5 rounded border border-border bg-muted/30 p-2">
                      {(["hour_of_day", "file_count", "duration_minutes", "usb_connected", "has_ext_email", "visited_exfil_domain", "is_outside_hours", "is_weekend", "max_sensitivity"] as const).map((k) => {
                        const selected = sessions[selectedSessionIdx]
                        return (
                          <div key={k} className="flex flex-col">
                            <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                              {k.replace(/_/g, " ")}
                            </span>
                            <span className={`font-mono text-xs font-medium ${
                              (k === "usb_connected" || k === "has_ext_email" || k === "visited_exfil_domain") && selected[k]
                                ? "text-amber-500"
                                : "text-foreground"
                            }`}>
                              {String(selected[k] ?? "—")}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
              
              {/* Pipeline Test Controls */}
              <div className="flex items-center justify-between border-t border-border pt-4">
                <div className="space-y-1">
                  <h3 className="font-mono text-xs font-medium uppercase tracking-wider text-foreground">
                    Pipeline Mode
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPipelineMode('test')}
                      className={`rounded border px-2 py-1 font-mono text-[10px] font-medium uppercase transition-colors ${
                        pipelineMode === 'test'
                          ? "border-blue-500/50 bg-blue-500/20 text-blue-600"
                          : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Test Sessions
                    </button>
                    <button
                      onClick={() => setPipelineMode('real')}
                      className={`rounded border px-2 py-1 font-mono text-[10px] font-medium uppercase transition-colors ${
                        pipelineMode === 'real'
                          ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-600"
                          : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Real Data Collection
                    </button>
                  </div>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {pipelineMode === 'real' 
                      ? "Data Agent (collect) → Behavior Agent → Risk Agent"
                      : "Test Session → Behavior Agent → Risk Agent (if flagged)"
                    }
                  </p>
                </div>
                <Button
                  onClick={runPipelineTest}
                  disabled={pipelineRunning || (pipelineMode === 'test' && sessions.length === 0)}
                  className="gap-2 rounded-md bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {pipelineRunning
                    ? <><Loader2 className="h-4 w-4 animate-spin" />Running...</>
                    : <><Play className="h-4 w-4" />Start Pipeline</>
                  }
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Pipeline Test Results */}
      {pipelineResult && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4"
        >
          <Card className="rounded border-border">
            <CardHeader className="border-b border-border p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Pipeline Test Results
                </span>
                <div className="flex items-center gap-2">
                  {(() => {
                    const llmThreat = checkLLMThreatDetection(pipelineResult.behaviorResult)
                    const ifFlagged = pipelineResult.behaviorResult.flagged
                    const detectionSource = ifFlagged ? 'IF Model' : llmThreat ? 'LLM Analysis' : 'None'
                    const priority = ifFlagged ? 'HIGH' : llmThreat ? 'MEDIUM' : 'NONE'
                    
                    return (
                      <>
                        <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                          ifFlagged || llmThreat
                            ? "border-red-500/30 bg-red-500/10 text-red-600"
                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                        }`}>
                          {ifFlagged || llmThreat ? `${detectionSource} THREAT` : "NORMAL"}
                        </span>
                        {(ifFlagged || llmThreat) && (
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            priority === 'HIGH'
                              ? "border-red-500/30 bg-red-500/10 text-red-600"
                              : "border-amber-500/30 bg-amber-500/10 text-amber-600"
                          }`}>
                            {priority} PRIORITY
                          </span>
                        )}
                        {pipelineResult.riskResult && (
                          <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            pipelineResult.riskResult.decision === "ESCALATE" || pipelineResult.riskResult.decision === "BLOCK"
                              ? "border-red-500/30 bg-red-500/10 text-red-600"
                              : pipelineResult.riskResult.decision === "MONITOR"
                              ? "border-amber-500/30 bg-amber-500/10 text-amber-600"
                              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                          }`}>
                            {pipelineResult.riskResult.decision}
                          </span>
                        )}
                      </>
                    )
                  })()}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid gap-4 lg:grid-cols-2">
                {/* Behavior Agent Results */}
                <div className="space-y-3">
                  <h4 className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Monitor A (Behavior Agent)
                  </h4>
                  <div className="rounded border border-border bg-muted/30 p-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="font-mono text-[9px] uppercase text-muted-foreground">User</span>
                        <p className="font-mono font-medium">{pipelineResult.behaviorResult.user_id}</p>
                      </div>
                      <div>
                        <span className="font-mono text-[9px] uppercase text-muted-foreground">Score</span>
                        <p className="font-mono font-medium">{pipelineResult.behaviorResult.combined_score.toFixed(4)}</p>
                      </div>
                      <div>
                        <span className="font-mono text-[9px] uppercase text-muted-foreground">Verdict</span>
                        <p className="font-mono font-medium">{pipelineResult.behaviorResult.detection_agent_analysis.verdict}</p>
                      </div>
                      <div>
                        <span className="font-mono text-[9px] uppercase text-muted-foreground">Confidence</span>
                        <p className="font-mono font-medium">{pipelineResult.behaviorResult.confidence.toUpperCase()}</p>
                      </div>
                    </div>
                    {pipelineResult.behaviorResult.triggered_rules.length > 0 && (
                      <div>
                        <span className="font-mono text-[9px] uppercase text-muted-foreground">Triggered Rules</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {pipelineResult.behaviorResult.triggered_rules.map((rule) => (
                            <span key={rule} className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] text-amber-600">
                              {rule}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="font-mono text-[9px] uppercase text-muted-foreground">Analysis</span>
                      <p className="text-xs leading-relaxed mt-1">{pipelineResult.behaviorResult.detection_agent_analysis.analyst_note}</p>
                    </div>
                  </div>
                </div>

                {/* Risk Agent Results */}
                <div className="space-y-3">
                  <h4 className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Risk Decision Agent
                  </h4>
                  {pipelineResult.riskResult ? (
                    <div className="rounded border border-border bg-muted/30 p-3 space-y-2">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="font-mono text-[9px] uppercase text-muted-foreground">Decision</span>
                          <p className="font-mono font-medium">{pipelineResult.riskResult.decision}</p>
                        </div>
                        <div>
                          <span className="font-mono text-[9px] uppercase text-muted-foreground">Risk Level</span>
                          <p className="font-mono font-medium">{pipelineResult.riskResult.risk_level}</p>
                        </div>
                        <div>
                          <span className="font-mono text-[9px] uppercase text-muted-foreground">Base Score</span>
                          <p className="font-mono font-medium">{pipelineResult.riskResult.base_score.toFixed(2)}</p>
                        </div>
                        <div>
                          <span className="font-mono text-[9px] uppercase text-muted-foreground">Adjusted Score</span>
                          <p className="font-mono font-medium">{pipelineResult.riskResult.adjusted_risk_score.toFixed(2)}</p>
                        </div>
                      </div>
                      <div>
                        <span className="font-mono text-[9px] uppercase text-muted-foreground">Recommended Action</span>
                        <p className="text-xs leading-relaxed mt-1">{pipelineResult.riskResult.recommended_action}</p>
                      </div>
                      <div>
                        <span className="font-mono text-[9px] uppercase text-muted-foreground">Decision Reasoning</span>
                        <p className="text-xs leading-relaxed mt-1">{pipelineResult.riskResult.decision_reasoning}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded border border-border bg-muted/30 p-3">
                      <p className="font-mono text-xs text-muted-foreground">
                        Session not flagged - no risk analysis performed
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Session Details */}
              <div className="mt-4 pt-4 border-t border-border">
                <h4 className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
                  Test Session Details
                </h4>
                <div className="grid grid-cols-4 gap-2 rounded border border-border bg-muted/30 p-2">
                  {Object.entries({
                    'Hour': pipelineResult.session.hour_of_day,
                    'Files': pipelineResult.session.file_count,
                    'USB': pipelineResult.session.usb_connected ? 'Yes' : 'No',
                    'Ext Email': pipelineResult.session.has_ext_email ? 'Yes' : 'No',
                    'Exfil Domain': pipelineResult.session.visited_exfil_domain ? 'Yes' : 'No',
                    'After Hours': pipelineResult.session.is_outside_hours ? 'Yes' : 'No',
                    'Duration': `${pipelineResult.session.duration_minutes?.toFixed(1)}m`,
                    'Sensitivity': pipelineResult.session.max_sensitivity
                  }).map(([key, value]) => (
                    <div key={key} className="flex flex-col">
                      <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                        {key}
                      </span>
                      <span className="font-mono text-xs font-medium text-foreground">
                        {String(value ?? '—')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="mt-4 grid gap-4 lg:grid-cols-2"
      >
        {/* High Priority Events */}
        <Card className="rounded border-border">
          <CardHeader className="border-b border-border p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                High Priority Events
              </span>
              <span className="rounded border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase text-red-600">
                3 Critical
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-3">
            <div className="space-y-2">
              {[
                { id: "EVT-001542", risk: 87, user: "USR-4521", type: "Suspicious Login" },
                { id: "EVT-001539", risk: 72, user: "USR-3892", type: "Data Exfiltration Attempt" },
                { id: "EVT-001535", risk: 68, user: "USR-1205", type: "Privilege Escalation" },
              ].map((event) => (
                <div
                  key={event.id}
                  className="flex items-center justify-between rounded border border-border bg-muted/30 p-2 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded border border-red-500/30 bg-red-500/10">
                      <span className="font-mono text-xs font-bold text-red-600">{event.risk}</span>
                    </div>
                    <div>
                      <p className="text-xs font-medium">{event.type}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {event.id} | {event.user}
                      </p>
                    </div>
                  </div>
                  <span className="rounded border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase text-red-600">
                    High
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Responses */}
        <Card className="rounded border-border">
          <CardHeader className="border-b border-border p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Recent Responses
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                Last 15 minutes
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-3">
            <div className="space-y-2">
              {[
                { action: "Session Terminated", target: "USR-4521", time: "2m ago", status: "completed" },
                { action: "MFA Challenge Sent", target: "USR-3892", time: "5m ago", status: "pending" },
                { action: "Account Locked", target: "USR-1205", time: "8m ago", status: "completed" },
              ].map((response, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded border border-border bg-muted/30 p-2 transition-colors hover:bg-muted/50"
                >
                  <div>
                    <p className="text-xs font-medium">{response.action}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">
                      {response.target} | {response.time}
                    </p>
                  </div>
                  <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase ${
                    response.status === "completed" 
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600" 
                      : "border-amber-500/30 bg-amber-500/10 text-amber-600"
                  }`}>
                    {response.status === "completed" ? "Done" : "Pending"}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
