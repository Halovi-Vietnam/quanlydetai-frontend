/**
 * Tạo ý tưởng mới
 * Trang full form để đề xuất ý tưởng nghiên cứu
 */
import { createIdea, type IdeaCreateData } from '@/services/api/ideas';
import { getMyProfile } from '@/services/api/profile';
import {
  loadFieldSelectOptions,
  loadIdeaLevelOptions,
  type SelectOption,
} from '@/utils/researchCatalogOptions';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import {
  PageContainer,
  ProForm,
  ProFormCheckbox,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { history, useModel } from '@umijs/max';
import { Button, Card, Col, Form, Input, Row, message } from 'antd';
import { useEffect, useState } from 'react';

const NewIdeaPage: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const [loading, setLoading] = useState(false);
  const [fieldOptions, setFieldOptions] = useState<SelectOption[]>([]);
  const [levelOptions, setLevelOptions] = useState<SelectOption[]>([]);
  const [proposerInfo, setProposerInfo] = useState<{
    name: string;
    unit: string;
  }>({
    name: '',
    unit: '',
  });

  // Tải lĩnh vực + cấp từ danh mục và thông tin hồ sơ người đề xuất
  useEffect(() => {
    void (async () => {
      const [fields, levels, profileRes] = await Promise.all([
        loadFieldSelectOptions(),
        loadIdeaLevelOptions(),
        getMyProfile().catch(() => null),
      ]);
      setFieldOptions(fields);
      setLevelOptions(levels.options);
      const profile = profileRes?.data;
      setProposerInfo({
        name: profile?.fullName?.trim() || currentUser?.name || '',
        unit:
          profile?.effectiveUnit ?? (profile?.departmentUnit?.name?.trim() || profile?.faculty?.trim() || currentUser?.unit || ''),
      });
    })();
  }, [currentUser?.id, currentUser?.name, currentUser?.unit]);

  const handleSubmit = async (values: IdeaCreateData) => {
    setLoading(true);
    try {
      const result = await createIdea(values);
      if (result.success) {
        message.success('Đã tạo ý tưởng thành công');
        history.push('/ideas/my');
      } else {
        message.error('Không thể tạo ý tưởng');
      }
    } catch (error) {
      message.error('Không thể tạo ý tưởng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer
      title="Tạo ý tưởng mới"
      subTitle="Đề xuất ý tưởng nghiên cứu khoa học"
      onBack={() => history.back()}
      extra={[
        <Button
          key="back"
          icon={<ArrowLeftOutlined />}
          onClick={() => history.push('/ideas/my')}
        >
          Về ý tưởng của tôi
        </Button>,
      ]}
    >
      <Card>
        <ProForm
          layout="vertical"
          onFinish={handleSubmit}
          submitter={{
            render: () => (
              <Button
                type="primary"
                htmlType="submit"
                icon={<SaveOutlined />}
                loading={loading}
              >
                Lưu nháp
              </Button>
            ),
          }}
          style={{ maxWidth: 640 }}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Người đề xuất">
                <Input
                  value={proposerInfo.name || currentUser?.name || ''}
                  title={proposerInfo.name || currentUser?.name || ''}
                  readOnly
                  disabled
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Đơn vị">
                <Input
                  value={proposerInfo.unit}
                  title={proposerInfo.unit}
                  readOnly
                  disabled
                  placeholder="Chưa cập nhật trên hồ sơ khoa học"
                />
              </Form.Item>
            </Col>
          </Row>
          <ProFormText
            name="title"
            label="Tiêu đề"
            placeholder="Nhập tiêu đề ý tưởng"
            rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}
          />
          <ProFormSelect
            name="field"
            label="Lĩnh vực"
            placeholder="Chọn lĩnh vực"
            options={fieldOptions}
            rules={[{ required: true, message: 'Vui lòng chọn lĩnh vực' }]}
            fieldProps={{ showSearch: true, optionFilterProp: 'label' }}
          />
          <ProFormCheckbox.Group
            name="suitableLevels"
            label="Cấp ý tưởng/đề tài"
            rules={[
              {
                required: true,
                message: 'Vui lòng chọn ít nhất một cấp ý tưởng/đề tài',
              },
            ]}
            options={levelOptions}
          />
          <ProFormTextArea
            name="summary"
            label="Tóm tắt"
            placeholder="Mô tả ngắn gọn về ý tưởng nghiên cứu"
            rules={[{ required: true, message: 'Vui lòng nhập tóm tắt' }]}
            fieldProps={{ rows: 6 }}
          />
        </ProForm>
      </Card>
    </PageContainer>
  );
};

export default NewIdeaPage;
