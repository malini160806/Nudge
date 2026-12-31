import type { WidgetTaskHandler, WidgetTaskHandlerProps } from 'react-native-android-widget';
import { loadWidgetData } from './widgetData';
import { SmallNextTaskWidget } from './components/SmallNextTaskWidget';
import { MediumTodayWidget } from './components/MediumTodayWidget';
import { LargeDashboardWidget } from './components/LargeDashboardWidget';
import { taskRepository } from '../db/taskRepository';
import { syncQueueRepository } from '../db/syncQueueRepository';
import { cancelAllTaskNotifications } from '../notifications/scheduler';
import { tasksApi } from '../api/tasks';

async function renderFor(widgetName: string, props: WidgetTaskHandlerProps) {
  const data = await loadWidgetData();

  switch (widgetName) {
    case 'NextTask':
      props.renderWidget(SmallNextTaskWidget({ task: data.nextTask }));
      break;
    case 'TodayTasks':
      props.renderWidget(MediumTodayWidget({ data }));
      break;
    case 'DashboardWidget':
      props.renderWidget(LargeDashboardWidget({ data }));
      break;
  }
}

async function completeTaskFromWidget(taskId: string) {
  const task = await taskRepository.get(taskId);
  if (!task) return;

  await cancelAllTaskNotifications(task);
  await taskRepository.upsert({ ...task, status: 'COMPLETED', completedAt: new Date().toISOString() });

  await syncQueueRepository.enqueue({
    idempotencyKey: crypto.randomUUID(),
    entityType: 'TASK',
    operationType: 'COMPLETE',
    entityId: taskId,
    payload: {},
    clientTimestamp: new Date().toISOString(),
  });

  tasksApi.complete(taskId).catch(() => undefined);
}

export const widgetTaskHandler: WidgetTaskHandler = async (props) => {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      await renderFor(props.widgetInfo.widgetName, props);
      break;
    case 'WIDGET_CLICK':
      if (props.clickAction === 'COMPLETE_TASK') {
        const taskId = props.clickActionData?.taskId as string | undefined;
        if (taskId) await completeTaskFromWidget(taskId);
        await renderFor(props.widgetInfo.widgetName, props);
      }
      break;
    case 'WIDGET_DELETED':
      break;
  }
};
