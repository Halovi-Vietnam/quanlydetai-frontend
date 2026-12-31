import type { CompletedResearchTask } from '@/services/api/profile';
import { formatVnd } from '@/utils/format';
import { ProList } from '@ant-design/pro-components';
import { Empty, Space, Tag } from 'antd';

/** Nhiệm vụ đã thanh lý trong hồ sơ khoa học (chỉ xem) */
export default function CompletedResearchTasks({
  tasks = [],
}: {
  tasks?: CompletedResearchTask[];
}) {
  if (!tasks.length) {
    return (
      <Empty
        description="Chưa tham gia đề tài nào"
        image={Empty.PRESENTED_IMAGE_SIMPLE}
      />
    );
  }
  return (
    <ProList<CompletedResearchTask>
      dataSource={tasks}
      rowKey="outlineId"
      metas={{
        title: {
          render: (_, r) => (
            <Space>
              <Tag color="blue">{r.code}</Tag>
              <span>{r.title}</span>
            </Space>
          ),
        },
        subTitle: {
          render: (_, r) =>
            r.classification ? <Tag>{r.classification}</Tag> : null,
        },
        description: {
          render: (_, r) => (
            <Space split="·" wrap>
              <Tag color={r.role === 'Chủ nhiệm' ? 'gold' : 'default'}>
                {r.role}
              </Tag>
              <span>Năm {r.year}</span>
              <span>Kinh phí {formatVnd(Number(r.budget || 0))}</span>
            </Space>
          ),
        },
      }}
    />
  );
}
