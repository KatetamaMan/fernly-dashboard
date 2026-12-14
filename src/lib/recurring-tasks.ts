import type { Task } from "../components/ui/fernly-project-dashboard";

export const repeatOptions = ["Daily", "Weekly", "Monthly", "Semi-annually", "Yearly"] as const;
export type Repeat = (typeof repeatOptions)[number];
export interface TaskBoard {
  day: string;
  tasks: Task[];
}

export function localDate(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function dayNumber(day: string) {
  return Date.parse(day + "T00:00:00Z") / 86400000;
}

function periodStart(day: string, repeat: Repeat, weekStart: number) {
  const start = new Date(day + "T12:00:00");
  if (repeat === "Weekly") {
    start.setDate(start.getDate() - (start.getDay() - weekStart + 7) % 7);
  } else if (repeat !== "Daily") {
    start.setDate(1);
    if (repeat === "Semi-annually") start.setMonth(start.getMonth() < 6 ? 0 : 6);
    if (repeat === "Yearly") start.setMonth(0);
  }
  return localDate(start);
}

export function advanceBoard(board: TaskBoard, day: string): TaskBoard {
  const elapsed = dayNumber(day) - dayNumber(board.day);
  const next: Task[] = [];
  const tasks = board.tasks.map((stored) => {
    const task = elapsed ? { ...stored, due: stored.due - elapsed } : stored;
    if (!task.repeat || !task.completedOn || task.status !== "done" || task.successorId) return task;
    const start = periodStart(day, task.repeat, task.weekStart ?? 1);
    if (task.completedOn >= start) return task;
    const series = task.series ?? task.id;
    const id = series + "-" + start;
    next.push({
      ...task, id, series, status: "todo", prog: 0, notes: 0,
      completedOn: undefined, successorId: undefined, due: dayNumber(start) - dayNumber(day),
    });
    return { ...task, successorId: id };
  });
  return elapsed || next.length ? { day, tasks: [...next, ...tasks] } : board;
}
