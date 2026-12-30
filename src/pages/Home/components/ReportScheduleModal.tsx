/**
 * Đặt lịch tự gửi báo cáo dashboard qua email.
 */
import {
  fetchReportSchedule,
  saveReportSchedule,
  type ReportSchedule,
  type ReportScheduleInput,
} from '@/services/api/home';
import {
  Alert,
  Checkbox,
  Form,
  Modal,
  Select,
  Skeleton,
  Switch,
  message,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAC_DINH: ReportScheduleInput = {
  enabled: true,
  frequency: 'MONTHLY',
  formats: ['EXCEL', 'PDF'],
  recipients: [],
};

/** Chỉ mount khi mở, nên mỗi lần mở là tải lại lịch mới nhất */
const ReportScheduleModal: React.FC<{ onClose: () => void }> = ({
  onClose,
}) => {
  const [form] = Form.useForm<ReportScheduleInput>();
  const [lich, setLich] = useState<ReportSchedule | null>();
  const [loi, setLoi] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchReportSchedule()
      .then((res) => setLich(res.data))
      .catch(() => setLoi(true));
  }, []);

  const luu = async (values: ReportScheduleInput) => {
    setSaving(true);
    try {
      const { data } = await saveReportSchedule(values);
      message.success(
        data.nextRunAt
          ? `Đã lưu. Lần gửi tới: ${dayjs(data.nextRunAt).format(
              'HH:mm DD/MM/YYYY',
            )}`
          : 'Đã tắt lịch gửi báo cáo',
      );
      onClose();
    } catch {
      // request đã tự hiện lỗi, giữ nguyên biểu mẫu để sửa
    } finally {
      setSaving(false);
    }
  };

  const cuoi = lich?.lastResult;
  return (
    <Modal
      title="Báo cáo tự động"
      open
      onCancel={onClose}
      onOk={form.submit}
      okText="Lưu lịch gửi"
      cancelText="Huỷ"
      confirmLoading={saving}
      okButtonProps={{ disabled: lich === undefined }}
    >
      {loi && (
        <Alert
          type="error"
          showIcon
          message="Không tải được lịch gửi. Đóng và mở lại."
        />
      )}
      {lich === undefined && !loi && <Skeleton active />}
      {lich !== undefined && (
        <Form
          form={form}
          layout="vertical"
          onFinish={luu}
          initialValues={lich ?? MAC_DINH}
        >
          <p>
            Đến hẹn, hệ thống tự lập báo cáo toàn trường và gửi email cho người
            nhận.
          </p>
          {cuoi && (
            <Alert
              style={{ marginBottom: 16 }}
              showIcon
              type={cuoi.notSent ? 'warning' : 'success'}
              message={`Lần gần nhất ${dayjs(cuoi.at).format(
                'HH:mm DD/MM/YYYY',
              )}: gửi được ${cuoi.sent}, không gửi được ${cuoi.notSent} email.`}
            />
          )}
          <Form.Item
            name="enabled"
            label="Bật lịch gửi"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
          <Form.Item name="frequency" label="Thời điểm gửi">
            <Select
              options={[
                { value: 'WEEKLY', label: '8:00 thứ Hai hằng tuần' },
                { value: 'MONTHLY', label: '8:00 ngày 1 hằng tháng' },
                { value: 'QUARTERLY', label: '8:00 ngày đầu mỗi quý' },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="formats"
            label="Định dạng"
            rules={[{ required: true, message: 'Chọn ít nhất một định dạng' }]}
          >
            <Checkbox.Group
              options={[
                { value: 'EXCEL', label: 'Excel' },
                { value: 'PDF', label: 'PDF' },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="recipients"
            label="Email người nhận"
            extra="Gõ email rồi nhấn Enter, tối đa 20 người."
            rules={[
              { required: true, message: 'Nhập ít nhất một email' },
              {
                validator: async (_, v: string[] = []) => {
                  const sai = v.filter((e) => !EMAIL.test(e));
                  if (sai.length)
                    throw new Error(`Email không hợp lệ: ${sai.join(', ')}`);
                  if (v.length > 20) throw new Error('Tối đa 20 người nhận');
                },
              },
            ]}
          >
            <Select
              mode="tags"
              open={false}
              suffixIcon={null}
              tokenSeparators={[',', ';', ' ']}
            />
          </Form.Item>
        </Form>
      )}
    </Modal>
  );
};

export default ReportScheduleModal;
