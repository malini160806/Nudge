import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetData } from '../widgetData';
import { formatTaskTime } from '../../utils/date';

export function MediumTodayWidget({ data }: { data: WidgetData }) {
  const { todayCount, todayCompleted, todayTasks } = data;
  const percent = todayCount ? Math.round((todayCompleted / todayCount) * 100) : 0;

  return (
    <FlexWidget
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12, flexDirection: 'row' }}
      clickAction="OPEN_APP"
    >
      <FlexWidget style={{ flexDirection: 'column', justifyContent: 'center', width: 64 }}>
        <TextWidget text={`${percent}%`} style={{ fontSize: 20, fontWeight: '800', color: '#128C7E' }} />
        <TextWidget text={`${todayCompleted}/${todayCount} done`} style={{ fontSize: 10, color: '#74847E' }} />
      </FlexWidget>

      <FlexWidget style={{ flex: 1, flexDirection: 'column', flexGap: 4 }}>
        <TextWidget text="TODAY" style={{ fontSize: 10, color: '#74847E', fontWeight: '600' }} />
        {todayTasks.length === 0 && <TextWidget text="Nothing scheduled today" style={{ fontSize: 12, color: '#74847E' }} />}
        {todayTasks.slice(0, 3).map((task) => (
          <FlexWidget
            key={task.id}
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
            clickAction="COMPLETE_TASK"
            clickActionData={{ taskId: task.id }}
          >
            <FlexWidget style={{ flex: 1 }}>
              <TextWidget
                text={task.title}
                style={{ fontSize: 12, color: task.status === 'COMPLETED' ? '#74847E' : '#172B26' }}
                maxLines={1}
                truncate="END"
              />
            </FlexWidget>
            <TextWidget text={formatTaskTime(task.dueAt)} style={{ fontSize: 10, color: '#74847E' }} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}
