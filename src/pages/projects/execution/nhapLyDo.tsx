import { Input, Modal, message } from 'antd';

/** Hỏi lý do bắt buộc; bấm Hủy thì trả null */
export function nhapLyDo(tieuDe: string): Promise<string | null> {
  let text = '';
  return new Promise((resolve) => {
    Modal.confirm({
      title: tieuDe,
      content: (
        <Input.TextArea
          rows={3}
          autoFocus
          placeholder="Nhập lý do…"
          onChange={(e) => {
            text = e.target.value;
          }}
        />
      ),
      okText: 'Xác nhận',
      cancelText: 'Hủy',
      onOk: () => {
        if (!text.trim()) {
          message.warning('Cần nhập lý do');
          return Promise.reject();
        }
        resolve(text.trim());
      },
      onCancel: () => resolve(null),
    });
  });
}
