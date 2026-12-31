import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetData } from '../widgetData';
import { formatTaskTime, dayjs } from '../../utils/date';

export function LargeDashboardWidget({ data }: { data: WidgetData }) {
  const { todayCount, todayCompleted, overdueTasks, upcomingTasks } = data;
  const percent = todayCount ? Math.round((todayCompleted / todayCount) * 100) : 0;
  const rows = [...overdueTasks, ...upcomingTasks].slice(0, 5);

  return (
    <FlexWidget
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 14, flexDirection: 'column' }}
    >
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }} clickAction="OPEN_APP">
        <TextWidget text={dayjs().format('ddd, MMM D')} style={{ fontSize: 13, fontWeight: '700', color: '#172B26' }} />
        <TextWidget text={`${percent}% today`} style={{ fontSize: 12, color: '#128C7E', fontWeight: '600' }} />
      </FlexWidget>

      <FlexWidget style={{ flex: 1, flexDirection: 'column', flexGap: 6, marginTop: 10 }}>
        {rows.length === 0 && <TextWidget text="Nothing pending — nice work!" style={{ fontSize: 12, color: '#74847E' }} />}
        {rows.map((task) => (
          <FlexWidget key={task.id} style={{ flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
            <FlexWidget
              style={{ width: 20, height: 20, borderRadius: 999, backgroundColor: task.isOverdue ? '#FEE2E2' : '#E6F4F2', alignItems: 'center', justifyContent: 'center' }}
              clickAction="COMPLETE_TASK"
              clickActionData={{ taskId: task.id }}
            >
              <TextWidget text="✓" style={{ fontSize: 11, color: task.isOverdue ? '#EF4444' : '#128C7E', fontWeight: '700' }} />
            </FlexWidget>
            <FlexWidget style={{ flex: 1, flexDirection: 'column' }} clickAction="OPEN_URI" clickActionData={{ uri: `nudge://task/${task.id}` }}>
              <TextWidget text={task.title} style={{ fontSize: 12, color: '#172B26' }} maxLines={1} truncate="END" />
              <TextWidget text={task.isOverdue ? 'Overdue' : formatTaskTime(task.dueAt)} style={{ fontSize: 10, color: task.isOverdue ? '#EF4444' : '#74847E' }} />
            </FlexWidget>
          </FlexWidget>
        ))}
      </FlexWidget>

      <FlexWidget style={{ flexDirection: 'row', flexGap: 8 }}>
        <FlexWidget
          style={{ flex: 1, backgroundColor: '#128C7E', borderRadius: 999, paddingVertical: 8, alignItems: 'center' }}
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'nudge://chat' }}
        >
          <TextWidget text="+ Quick add" style={{ fontSize: 12, color: '#FFFFFF', fontWeight: '600' }} />
        </FlexWidget>
        <FlexWidget
          style={{ flex: 1, backgroundColor: '#F7F9F8', borderRadius: 999, paddingVertical: 8, alignItems: 'center' }}
          clickAction="OPEN_APP"
        >
          <TextWidget text="Open Nudge" style={{ fontSize: 12, color: '#172B26', fontWeight: '600' }} />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  );
}
