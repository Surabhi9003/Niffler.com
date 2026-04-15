"use client"
import { TemplateTaskRow } from "./template-task-row"
import { useState } from "react"

type TemplateTask = {
  id: string
  title: string
  duration?: number
  children: TemplateTask[]
}

export function TemplatesPanel() {
  const [tasks, setTasks] = useState<TemplateTask[]>([])
const renderTask = (task: TemplateTask, path: number[] = []) => {
  return (
    <div key={task.id} className="p-3 border rounded space-y-2">
      
      <TemplateTaskRow
  title={task.title}
  duration={task.duration}
  onTitleChange={(value) => {
  const updated = [...tasks]
  let current = updated

  for (let i = 0; i < path.length - 1; i++) {
    current = current[path[i]].children
  }

  current[path[path.length - 1]].title = value
  setTasks(updated)
}}
  onAddSubtask={() => {
    const updated = [...tasks]
    let current = updated

    for (let i = 0; i < path.length; i++) {
      current = current[path[i]].children
    }

    current.push({
      id: crypto.randomUUID(),
      title: "Subtask",
      children: [],
    })

    setTasks(updated)
  }}
onDelete={() => {
  const updated = [...tasks]
  let current = updated

  for (let i = 0; i < path.length - 1; i++) {
    current = current[path[i]].children
  }

  current.splice(path[path.length - 1], 1)
  setTasks(updated)
}}
onDurationChange={(value) => {
  const updated = [...tasks]
  let current = updated

  for (let i = 0; i < path.length - 1; i++) {
    current = current[path[i]].children
  }

  current[path[path.length - 1]].duration = value
  setTasks(updated)
}}
onSetTimer={() => {
  console.log("Set timer for", task.title, task.duration)
}}

onStart={() => {
  console.log("Start task", task.title)
}}/>

      <div className="pl-4 space-y-2">
        {task.children.map((child, index) =>
          renderTask(child, [...path, index])
        )}
      </div>

    </div>
  )
}
  return (
    <div className="p-6">
      <h2 className="text-lg font-semibold mb-4">Templates</h2>

      <button
        className="mb-4 px-4 py-2 bg-primary text-white rounded"
        onClick={() =>
          setTasks([
            ...tasks,
            {
              id: crypto.randomUUID(),
              title: "New Task",
              children: [],
            },
          ])
        }
      >
        Add Parent Task
      </button>

     <div className="space-y-2">
  {tasks.map((task, index) => renderTask(task, [index]))}
</div>
    </div>
  )
}