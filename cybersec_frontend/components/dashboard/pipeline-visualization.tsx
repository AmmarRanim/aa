"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { agents, type AgentStatus } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import { 
  Database, 
  Brain, 
  AlertTriangle, 
  Swords,
  Shield,
  FileText,
  CheckCircle2,
  Loader2,
  Clock,
  AlertCircle
} from "lucide-react"

const agentIcons = {
  "data-agent": Database,
  "behavior-agent": Brain,
  "risk-behavior-agent": AlertTriangle,
  "attacker-agent": Swords,
  "response-agent": Shield,
  "reporting-agent": FileText,
}

const statusConfig: Record<AgentStatus, { 
  icon: typeof CheckCircle2
  color: string
  bgColor: string
  borderColor: string
  label: string
}> = {
  completed: {
    icon: CheckCircle2,
    color: "text-emerald-600",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/30",
    label: "COMPLETE"
  },
  processing: {
    icon: Loader2,
    color: "text-blue-600",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/30",
    label: "ACTIVE"
  },
  idle: {
    icon: Clock,
    color: "text-zinc-500",
    bgColor: "bg-zinc-500/10",
    borderColor: "border-zinc-500/30",
    label: "IDLE"
  },
  alert: {
    icon: AlertCircle,
    color: "text-red-600",
    bgColor: "bg-red-500/10",
    borderColor: "border-red-500/30",
    label: "ALERT"
  }
}

interface PipelineVisualizationProps {
  agentStatuses?: Record<string, AgentStatus>
}

export function PipelineVisualization({ agentStatuses }: PipelineVisualizationProps) {
  return (
    <div className="relative w-full overflow-x-auto py-4">
      <div className="flex min-w-max items-center justify-center gap-0 px-4">
        {agents.map((agent, index) => {
          const Icon = agentIcons[agent.slug as keyof typeof agentIcons]
          // Use dynamic status if provided, otherwise fall back to agent's default status
          const currentStatus = agentStatuses?.[agent.slug] ?? agent.status
          const config = statusConfig[currentStatus]
          const StatusIcon = config.icon
          const isProcessing = currentStatus === "processing"
          
          return (
            <div key={agent.id} className="flex items-center">
              {/* Agent Node */}
              <Link href={`/agents/${agent.slug}`}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={cn(
                    "group relative flex h-28 w-36 cursor-pointer flex-col items-center justify-center rounded border-2 p-3 transition-all hover:border-blue-500/50",
                    config.bgColor,
                    config.borderColor
                  )}
                >
                  {/* Icon */}
                  <div className={cn(
                    "mb-2 flex h-10 w-10 items-center justify-center rounded border",
                    config.borderColor,
                    config.bgColor
                  )}>
                    <Icon className={cn("h-5 w-5", config.color)} />
                  </div>

                  {/* Agent Name */}
                  <h3 className="text-center text-[11px] font-medium text-foreground">
                    {agent.name}
                  </h3>

                  {/* Status Badge */}
                  <div className={cn(
                    "mt-1.5 flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider",
                    config.bgColor,
                    config.color
                  )}>
                    <StatusIcon className={cn(
                      "h-2.5 w-2.5",
                      isProcessing && "animate-spin"
                    )} />
                    {config.label}
                  </div>
                </motion.div>
              </Link>

              {/* Connector Line */}
              {index < agents.length - 1 && (
                <div className="relative mx-1 h-0.5 w-12">
                  {/* Static line */}
                  <div className="absolute inset-0 bg-border" />
                  
                  {/* Animated pulse */}
                  <motion.div
                    className="absolute inset-y-0 left-0 w-4 bg-blue-500"
                    animate={{
                      x: [0, 32, 0],
                      opacity: [0.8, 0.3, 0.8],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: index * 0.2,
                    }}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
