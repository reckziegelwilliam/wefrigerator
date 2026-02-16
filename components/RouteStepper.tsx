'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, MapPin, ThumbsUp, AlertTriangle, PackageOpen, ChevronDown, ChevronUp } from 'lucide-react'
import { addRouteCheck, completeRouteAssignment } from '@/app/actions/routes'
import { toast } from 'sonner'
import { Fridge } from '@/lib/types'

interface RouteStepperProps {
  assignmentId: string
  fridges: Fridge[]
}

interface CheckData {
  condition: string
  note: string
}

const CONDITION_ICONS: Record<string, string> = {
  clean: '✓',
  needs_cleaning: '!',
  overflowing: '↑',
  empty: '○',
}

const CONDITION_COLORS: Record<string, string> = {
  clean: 'bg-green-100 text-green-700 border-green-300',
  needs_cleaning: 'bg-amber-100 text-amber-700 border-amber-300',
  overflowing: 'bg-blue-100 text-blue-700 border-blue-300',
  empty: 'bg-red-100 text-red-700 border-red-300',
}

export function RouteStepper({ assignmentId, fridges }: RouteStepperProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [checks, setChecks] = useState<Record<string, CheckData>>({})
  const [submitting, setSubmitting] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [completedSteps, setCompletedSteps] = useState<Record<string, string>>({})

  const currentFridge = fridges[currentStep]
  const isLastStep = currentStep === fridges.length - 1
  const progress = ((currentStep) / fridges.length) * 100
  const completedProgress = (Object.keys(completedSteps).length / fridges.length) * 100

  const submitCheck = async (condition: string, note?: string) => {
    setSubmitting(true)

    try {
      const result = await addRouteCheck(
        assignmentId,
        currentFridge.id,
        condition,
        note
      )

      if (result.success) {
        setCompletedSteps(prev => ({ ...prev, [currentFridge.id]: condition }))

        if (isLastStep) {
          const completeResult = await completeRouteAssignment(assignmentId)

          if (completeResult.success) {
            toast.success('Route completed! Great work!')
            router.push('/volunteer/routes')
            router.refresh()
          } else {
            toast.error(completeResult.error || 'Failed to complete route')
          }
        } else {
          setCurrentStep(currentStep + 1)
          setShowDetails(false)
          toast.success('Check recorded')
        }
      } else {
        toast.error(result.error || 'Failed to save check')
      }
    } catch (error) {
      console.error('Submit error:', error)
      toast.error('An error occurred')
    } finally {
      setSubmitting(false)
    }
  }

  const handleQuickCheck = (condition: string) => {
    submitCheck(condition)
  }

  const handleDetailedSubmit = () => {
    const check = checks[currentFridge.id]

    if (!check?.condition) {
      toast.error('Please select a condition')
      return
    }

    submitCheck(check.condition, check.note)
  }

  const updateCheck = (field: 'condition' | 'note', value: string) => {
    setChecks({
      ...checks,
      [currentFridge.id]: {
        ...checks[currentFridge.id],
        [field]: value,
      },
    })
  }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">
                Stop {currentStep + 1} of {fridges.length}
              </span>
              <span className="text-muted-foreground">{Math.round(completedProgress)}% complete</span>
            </div>
            <Progress value={completedProgress} />

            {/* Previous check summary */}
            {Object.keys(completedSteps).length > 0 && (
              <div className="flex items-center gap-1.5 pt-1">
                {fridges.map((fridge, idx) => {
                  const condition = completedSteps[fridge.id]
                  const isCurrent = idx === currentStep
                  if (condition) {
                    return (
                      <div
                        key={fridge.id}
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${CONDITION_COLORS[condition]}`}
                        title={`${fridge.name}: ${condition}`}
                      >
                        {CONDITION_ICONS[condition]}
                      </div>
                    )
                  }
                  return (
                    <div
                      key={fridge.id}
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border ${
                        isCurrent
                          ? 'border-foreground bg-foreground text-background font-bold'
                          : 'border-muted-foreground/30 text-muted-foreground'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Current Fridge Check */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                {currentFridge.name}
              </CardTitle>
              <CardDescription className="mt-2">
                {currentFridge.address || 'No address provided'}
              </CardDescription>
            </div>
            <Badge variant="secondary">
              {currentStep + 1}/{fridges.length}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Quick Check Buttons */}
          <div className="space-y-3">
            <Label>Quick Check</Label>
            <div className="grid grid-cols-3 gap-3">
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2 border-2 hover:bg-green-50 hover:border-green-400 hover:text-green-700"
                onClick={() => handleQuickCheck('clean')}
                disabled={submitting}
              >
                <ThumbsUp className="w-6 h-6" />
                <span className="text-sm font-medium">All Good</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2 border-2 hover:bg-amber-50 hover:border-amber-400 hover:text-amber-700"
                onClick={() => handleQuickCheck('needs_cleaning')}
                disabled={submitting}
              >
                <AlertTriangle className="w-6 h-6" />
                <span className="text-sm font-medium">Needs Attention</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto py-4 flex flex-col items-center gap-2 border-2 hover:bg-red-50 hover:border-red-400 hover:text-red-700"
                onClick={() => handleQuickCheck('empty')}
                disabled={submitting}
              >
                <PackageOpen className="w-6 h-6" />
                <span className="text-sm font-medium">Empty</span>
              </Button>
            </div>
            {submitting && (
              <p className="text-sm text-muted-foreground text-center">Saving...</p>
            )}
          </div>

          {/* Expandable Details Section */}
          <div className="border-t pt-4">
            <button
              type="button"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-full"
              onClick={() => setShowDetails(!showDetails)}
            >
              {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              <span>More options &amp; notes</span>
            </button>

            {showDetails && (
              <div className="mt-4 space-y-6">
                {/* Full Condition Radio Group */}
                <div className="space-y-3">
                  <Label>Fridge Condition *</Label>
                  <RadioGroup
                    value={checks[currentFridge.id]?.condition || ''}
                    onValueChange={(value) => updateCheck('condition', value)}
                  >
                    <div className="flex items-center space-x-2 border rounded-lg p-3">
                      <RadioGroupItem value="clean" id="clean" />
                      <label htmlFor="clean" className="cursor-pointer flex-1">
                        <div className="font-medium">Clean</div>
                        <div className="text-sm text-muted-foreground">In good condition</div>
                      </label>
                    </div>
                    <div className="flex items-center space-x-2 border rounded-lg p-3">
                      <RadioGroupItem value="needs_cleaning" id="needs_cleaning" />
                      <label htmlFor="needs_cleaning" className="cursor-pointer flex-1">
                        <div className="font-medium">Needs Cleaning</div>
                        <div className="text-sm text-muted-foreground">Requires attention</div>
                      </label>
                    </div>
                    <div className="flex items-center space-x-2 border rounded-lg p-3">
                      <RadioGroupItem value="overflowing" id="overflowing" />
                      <label htmlFor="overflowing" className="cursor-pointer flex-1">
                        <div className="font-medium">Overflowing</div>
                        <div className="text-sm text-muted-foreground">Too much inventory</div>
                      </label>
                    </div>
                    <div className="flex items-center space-x-2 border rounded-lg p-3">
                      <RadioGroupItem value="empty" id="empty" />
                      <label htmlFor="empty" className="cursor-pointer flex-1">
                        <div className="font-medium">Empty</div>
                        <div className="text-sm text-muted-foreground">Needs restocking</div>
                      </label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Notes */}
                <div className="space-y-3">
                  <Label>Notes (optional)</Label>
                  <Textarea
                    placeholder="Any additional observations or actions taken..."
                    value={checks[currentFridge.id]?.note || ''}
                    onChange={(e) => updateCheck('note', e.target.value)}
                    maxLength={500}
                  />
                </div>

                {/* Detailed Submit */}
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                    disabled={currentStep === 0 || submitting}
                  >
                    Previous
                  </Button>
                  <Button
                    onClick={handleDetailedSubmit}
                    disabled={submitting}
                    className="flex-1"
                  >
                    {submitting ? (
                      'Saving...'
                    ) : isLastStep ? (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Complete Route
                      </>
                    ) : (
                      'Next Stop'
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

