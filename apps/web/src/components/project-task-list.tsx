import type { Messages } from '@mindloom/shared';
import { formatActionPlanMoney, stripActionPlanMarker } from '../lib/action-plan';

export interface ProjectTaskItem {
  id: string;
  title: string;
  description_md: string | null;
  status: string;
  priority: number;
  estimated_cost_amount: number | null;
  due_date: string | null;
}

function statusLabel(status: string, messages: Messages): string {
  switch (status) {
    case 'in_progress':
      return messages.projectTaskStatusInProgress;
    case 'blocked':
      return messages.projectTaskStatusBlocked;
    case 'done':
      return messages.projectTaskStatusDone;
    default:
      return messages.projectTaskStatusTodo;
  }
}

export function ProjectTaskList({
  tasks,
  locale,
  dateLocale,
  currencyCode,
  messages,
}: {
  tasks: ProjectTaskItem[];
  locale: 'tr' | 'en';
  dateLocale: string;
  currencyCode: string;
  messages: Messages;
}) {
  if (tasks.length === 0) {
    return null;
  }

  return (
    <section className="attachment-gallery project-task-section">
      <div className="panel-heading">
        <h2 className="panel-title">{messages.projectTasksTitle}</h2>
        <span className="status">{tasks.length}</span>
      </div>
      <ul className="project-task-list">
        {tasks.map((task) => {
          const description = stripActionPlanMarker(task.description_md);
          return (
            <li className="project-task-item" key={task.id}>
              <div className="project-task-head">
                <span className={`project-task-status project-task-status-${task.status}`}>
                  {statusLabel(task.status, messages)}
                </span>
                <strong>{task.title}</strong>
                <span className="status">
                  {messages.projectTaskPriority}: {task.priority}
                </span>
              </div>
              {description ? <p className="project-task-description">{description}</p> : null}
              <div className="project-task-meta">
                {task.due_date ? (
                  <span className="status">
                    {messages.projectTaskDue}:{' '}
                    {new Date(`${task.due_date}T00:00:00`).toLocaleDateString(dateLocale)}
                  </span>
                ) : null}
                {task.estimated_cost_amount !== null ? (
                  <span className="status">
                    {messages.projectTaskCost}:{' '}
                    {formatActionPlanMoney(task.estimated_cost_amount, currencyCode, locale)}
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
