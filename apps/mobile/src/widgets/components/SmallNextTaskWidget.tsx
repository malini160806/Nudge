import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { TaskDto } from '@nudge/shared';
import { formatTaskTime, remainingLabel } from '../../utils/date';

export function SmallNextTaskWidget({ task }: { task: TaskDto | null }) {
  return (
    <FlexWidget
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12, flexDirection: 'column', justifyContent: 'space-between' }}
      clickAction="OPEN_APP"
    >
      <TextWidget text="NEXT UP" style={{ fontSize: 10, color: '#74847E', fontWeight: '600' }} />

      {task ? (
        <FlexWidget style={{ flexDirection: 'column', flexGap: 2 }}>
          <TextWidget text={task.title} style={{ fontSize: 14, fontWeight: '700', color: '#172B26' }} maxLines={2} truncate="END" />
          <TextWidget text={formatTaskTime(task.dueAt)} style={{ fontSize: 11, color: '#128C7E' }} />
          <TextWidget text={remainingLabel(task.dueAt) ?? ''} style={{ fontSize: 10, color: '#74847E' }} />
        </FlexWidget>
      ) : (
        <TextWidget text="Nothing scheduled" style={{ fontSize: 12, color: '#74847E' }} />
      )}

      {task && (
        <FlexWidget
          style={{ backgroundColor: '#128C7E', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 10, alignItems: 'center' }}
          clickAction="COMPLETE_TASK"
          clickActionData={{ taskId: task.id }}
        >
          <TextWidget text="Mark complete" style={{ fontSize: 11, color: '#FFFFFF', fontWeight: '600' }} />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
