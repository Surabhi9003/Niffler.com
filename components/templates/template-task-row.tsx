type TemplateTaskRowProps = {
  title: string
  duration?: number
  onTitleChange?: (value: string) => void
  onDurationChange?: (value: number) => void
  onAddSubtask?: () => void
  onDelete?: () => void
  onStart?: () => void
  onSetTimer?: () => void
}

export function TemplateTaskRow({
  title,
  duration,
  onTitleChange,
  onDurationChange,
  onAddSubtask,
  onDelete,
  onStart,
  onSetTimer,
}: TemplateTaskRowProps) {
  return (
    <div className="p-3 border rounded space-y-3">
      <input
        className="w-full border rounded px-3 py-2"
        value={title}
        onChange={(e) => onTitleChange?.(e.target.value)}
        placeholder="Task name"
      />

      <div className="flex flex-wrap gap-2 items-center">
        <input
          type="number"
          className="w-24 border rounded px-3 py-2"
          value={duration ?? ""}
          onChange={(e) => onDurationChange?.(Number(e.target.value))}
          placeholder="Min"
        />

        <button
          className="px-3 py-2 border rounded"
          onClick={onSetTimer}
        >
          Set Timer
        </button>

        <button
          className="px-3 py-2 border rounded"
          onClick={onStart}
        >
          Start
        </button>

        <button
          className="px-3 py-2 border rounded"
          onClick={onAddSubtask}
        >
          Add Subtask
        </button>

        <button
          className="px-3 py-2 border rounded text-red-600"
          onClick={onDelete}
        >
          Delete
        </button>
      </div>
    </div>
  )
}