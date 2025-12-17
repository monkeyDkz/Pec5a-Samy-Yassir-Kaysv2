import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

export interface TimelineStep {
  label: string
  date?: Date | string
  completed: boolean
  current?: boolean
}

interface TimelineStepperProps {
  steps: TimelineStep[]
  orientation?: "vertical" | "horizontal"
}

export function TimelineStepper({ steps, orientation = "vertical" }: TimelineStepperProps) {
  if (orientation === "horizontal") {
    return (
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <div key={index} className="flex items-center flex-1">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "flex items-center justify-center h-8 w-8 rounded-full border-2",
                  step.completed ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground",
                  step.current && "border-primary",
                )}
              >
                {step.completed ? <Check className="h-4 w-4" /> : <span className="text-xs">{index + 1}</span>}
              </div>
              <div className="mt-2 text-center">
                <p
                  className={cn(
                    "text-xs font-medium",
                    step.completed || step.current ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {step.label}
                </p>
                {step.date && (
                  <p className="text-xs text-muted-foreground">
                    {typeof step.date === "string" ? step.date : step.date.toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
            {index < steps.length - 1 && (
              <div className={cn("flex-1 h-0.5 mx-2", step.completed ? "bg-primary" : "bg-muted")} />
            )}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {steps.map((step, index) => (
        <div key={index} className="flex gap-4">
          <div className="flex flex-col items-center">
            <div
              className={cn(
                "flex items-center justify-center h-8 w-8 rounded-full border-2",
                step.completed ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground",
                step.current && "border-primary",
              )}
            >
              {step.completed ? <Check className="h-4 w-4" /> : <span className="text-xs">{index + 1}</span>}
            </div>
            {index < steps.length - 1 && (
              <div className={cn("w-0.5 flex-1 my-1", step.completed ? "bg-primary" : "bg-muted")} />
            )}
          </div>
          <div className="flex-1 pb-4">
            <p
              className={cn(
                "font-medium",
                step.completed || step.current ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {step.label}
            </p>
            {step.date && (
              <p className="text-sm text-muted-foreground mt-1">
                {typeof step.date === "string" ? step.date : step.date.toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
