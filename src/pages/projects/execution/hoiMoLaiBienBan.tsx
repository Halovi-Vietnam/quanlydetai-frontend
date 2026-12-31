import { moLaiBienBanCuoiKy } from '@/services/api/module56';
import { Input, Modal, message } from 'antd';

/** Hỏi lý do rồi mở lại biên bản đánh giá cuối kỳ đã khóa */
export function hoiMoLaiBienBan(
  outlineId: number,
  onDone: () => void | Promise<void>,
) {
  let reason = '';
  Modal.confirm({
    title: 'Mở lại biên bản',
    okText: 'Mở lại',
    cancelText: 'Hủy',
    content: (
      <Input.TextArea
        rows={3}
        placeholder="Lý do (tối thiểu 5 ký tự)"
        onChange={(e) => {
          reason = e.target.value;
        }}
      />
    ),
    onOk: async () => {
      if (reason.trim().length < 5) {
        message.warning('Lý do tối thiểu 5 ký tự');
        return Promise.reject();
      }
      await moLaiBienBanCuoiKy(outlineId, reason.trim());
      await onDone();
    },
  });
}
